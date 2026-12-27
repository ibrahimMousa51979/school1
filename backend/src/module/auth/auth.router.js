import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { passwordResetModel } from "../../../models/user/passwordReset.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { isValidInternationalPhone, passwordOtpChannelsConfigured, passwordResetChannelsReady, sendPasswordOtpEmail, sendPasswordOtpSms, sendPasswordResetEmail, sendPasswordResetSms } from "../../utils/passwordResetDelivery.js";
import { passwordChangeOtpModel } from "../../../models/user/passwordChangeOtp.model.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { userModel } from "../../../models/user/user.model.js";

const router = Router();
const genericResetMessage = "If an account matches those details and delivery is available, a reset code has been sent.";
const requestWindows = new Map();
function requestAllowed(key) {
  const now = Date.now();
  if (requestWindows.size > 5000) for (const [address, entry] of requestWindows) if (now - entry.startedAt > 15 * 60_000) requestWindows.delete(address);
  const entry = requestWindows.get(key);
  if (!entry || now - entry.startedAt >= 15 * 60_000) { requestWindows.set(key, { startedAt: now, count: 1 }); return true; }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}
function resetCodeHash(code) { return createHmac("sha256", process.env.JWT_SECRET || "missing-server-secret").update(code).digest("hex"); }

// ---- Security questions + OTP length choice (4 or 6 digits) ----
export const SECURITY_QUESTIONS = [
  { id: "birth_date", ar: "ما تاريخ ميلادك؟", en: "What is your date of birth?" },
  { id: "pet_name", ar: "ما اسم حيوان ربيته؟", en: "What was the name of a pet you raised?" },
  { id: "country_visited", ar: "ما أول دولة زرتها؟", en: "What was the first country you visited?" },
  { id: "loved_one", ar: "ما اسم شخص عزيز عليك؟", en: "What is the name of a loved one?" },
  { id: "mother_name", ar: "ما اسم والدتك؟", en: "What is your mother's name?" },
  { id: "birth_city", ar: "في أي مدينة وُلدت؟", en: "In which city were you born?" },
  { id: "first_school", ar: "ما اسم أول مدرسة التحقت بها؟", en: "What was your first school?" },
  { id: "favorite_teacher", ar: "ما اسم معلمك المفضل؟", en: "What is your favourite teacher's name?" },
];
const questionIds = new Set(SECURITY_QUESTIONS.map((q) => q.id));
// Normalize answers so harmless typing differences still match: Arabic
// diacritics/tatweel removed, letter variants unified, Arabic-Indic digits
// converted, case and extra spaces ignored. The normalized answer is only
// ever stored as a bcrypt hash.
function normalizeAnswer(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}
function validOtpLength(value, fallback = 6) {
  const n = Number(value);
  return n === 4 || n === 6 ? n : fallback;
}
function defaultOtpLength(user) {
  return validOtpLength(user?.otpLength, validOtpLength(process.env.OTP_LENGTH, 6));
}
function makeCode(length) {
  return String(randomInt(0, 10 ** length)).padStart(length, "0");
}
async function checkSecurityAnswer(user, questionId, answer) {
  // Returns true only for the exact question the user chose + correct answer.
  // Failed attempts are counted; 5 failures lock the option for one hour.
  if (!user?.securityQuestionId || !user?.securityAnswerHash) return false;
  if (user.securityQuestionLockedUntil && user.securityQuestionLockedUntil > new Date()) return false;
  const ok = questionId === user.securityQuestionId
    && await bcrypt.compare(normalizeAnswer(answer), user.securityAnswerHash).catch(() => false);
  if (ok) {
    await userModel.updateOne({ _id: user._id }, { $set: { securityQuestionAttempts: 0, securityQuestionLockedUntil: null } });
    return true;
  }
  const attempts = Number(user.securityQuestionAttempts || 0) + 1;
  await userModel.updateOne({ _id: user._id }, { $set: {
    securityQuestionAttempts: attempts >= 5 ? 0 : attempts,
    securityQuestionLockedUntil: attempts >= 5 ? new Date(Date.now() + 60 * 60_000) : null,
  } });
  return false;
}

router.get("/security-questions", (req, res) => res.json({ questions: SECURITY_QUESTIONS }));

router.get("/security-settings", authenticate, async (req, res) => {
  const user = await userModel.findById(req.user._id).select("securityQuestionId otpLength email phone");
  if (!user) return res.status(401).json({ message: "Unauthorized." });
  const configured = passwordOtpChannelsConfigured();
  const phone = await phoneForUser(user);
  return res.json({
    securityQuestionId: user.securityQuestionId || "",
    hasSecurityQuestion: Boolean(user.securityQuestionId),
    otpLength: defaultOtpLength(user),
    emailHint: maskEmail(user.email),
    phoneHint: maskPhone(phone),
    smsConfigured: configured.sms,
    emailConfigured: configured.email,
    phoneOnFile: isValidInternationalPhone(phone),
  });
});

router.put("/security-settings", authenticate, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const questionId = String(req.body?.questionId || "");
  const answer = normalizeAnswer(req.body?.answer);
  const otpLength = validOtpLength(req.body?.otpLength, 0);
  if (!currentPassword || !questionIds.has(questionId) || answer.length < 3 || answer.length > 100 || !otpLength) {
    return res.status(400).json({ message: "Choose a security question, enter an answer of at least 3 characters, choose a 4- or 6-digit code, and enter your current password." });
  }
  const addressKey = `security-settings:${req.user._id}:${String(req.ip || req.socket?.remoteAddress || "unknown")}`;
  if (!requestAllowed(addressKey)) return res.status(429).json({ message: "Too many requests. Wait a few minutes and try again." });
  const user = await userModel.findById(req.user._id).select("+password");
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ message: "The current password is incorrect." });
  }
  user.securityQuestionId = questionId;
  user.securityAnswerHash = await bcrypt.hash(answer, 12);
  user.securityQuestionAttempts = 0;
  user.securityQuestionLockedUntil = null;
  user.otpLength = otpLength;
  await user.save();
  return res.json({ message: "Security settings saved.", securityQuestionId: questionId, otpLength });
});

// Forgot password alternative: answer the chosen security question.
// Generic errors + attempt lockout; choose an answer others cannot guess.
router.post("/reset-password/security-question", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const questionId = String(req.body?.questionId || "");
  const answer = String(req.body?.answer || "");
  const newPassword = String(req.body?.newPassword || "");
  if (!email || !questionIds.has(questionId) || !answer || newPassword.length < 10 || newPassword.length > 128) {
    return res.status(400).json({ message: "Enter your email, your security question and answer, and a new password of 10 to 128 characters." });
  }
  const addressKey = `security-reset:${String(req.ip || req.socket?.remoteAddress || "unknown")}`;
  if (!requestAllowed(addressKey)) return res.status(429).json({ message: "Too many requests. Wait a few minutes and try again." });
  const user = await userModel.findOne({ email }).select("+securityAnswerHash +securityQuestionAttempts +securityQuestionLockedUntil");
  const ok = user ? await checkSecurityAnswer(user, questionId, answer) : false;
  if (!ok) return res.status(400).json({ message: "The security answer could not be verified. Check the question and answer, or use a code sent to your email and phone." });
  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await passwordResetModel.deleteOne({ user: user._id });
  return res.json({ message: "Password updated. Sign in with your new password." });
});

router.post("/sign-in", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!email || !password || email.length > 254 || password.length > 128) return res.status(400).json({ message: "Enter your email and password." });
  if (!process.env.JWT_SECRET) return res.status(500).json({ message: "Authentication is not configured." });
  const user = await userModel.findOne({ email }).select("+password");
  const DUMMY_HASH = "$2b$12$abcdefghijklmnopqrstuuVzvXxJkJkJkJkJkJkJkJkJkJkJkJkJkJk";
  const passwordOk = await bcrypt.compare(password, user?.password || DUMMY_HASH).catch(() => false);
  if (!user || !passwordOk) return res.status(401).json({ message: "Email or password is incorrect." });
  const token = jwt.sign({ sub: user._id.toString(), role: user.role, ver: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "12h", algorithm: "HS256" });
  return res.json({ token, user: { id: user._id, name: user.name, email: user.email, employeeId: user.employeeId, role: user.role, language: user.language } });
});

router.post("/forgot-password", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const channel = String(req.body?.channel || "both").toLowerCase();
  if (!email || !["email", "sms", "both"].includes(channel)) return res.status(400).json({ message: "Enter your account email and choose a recovery method." });
  const requested = { email: channel !== "sms", sms: channel !== "email" };
  const deliveryAvailable = passwordResetChannelsReady(requested);
  const addressKey = String(req.ip || req.socket?.remoteAddress || "unknown");
  if (!requestAllowed(addressKey)) return res.json({ message: genericResetMessage, deliveryAvailable });
  try {
    const user = await userModel.findOne({ email });
    if (!user || !deliveryAvailable) return res.json({ message: genericResetMessage, deliveryAvailable });
    const existing = await passwordResetModel.findOne({ user: user._id });
    if (existing && Date.now() - existing.requestedAt.getTime() < 60_000) return res.json({ message: genericResetMessage, deliveryAvailable });
    let phone = user.phone;
    if (!phone && user.role === "parent") phone = (await schoolGuardianModel.findOne({ user: user._id }).select("phone"))?.phone;
    const codeLength = defaultOtpLength(user);
    const code = makeCode(codeLength);
    const reset = await passwordResetModel.findOneAndUpdate(
      { user: user._id },
      { $set: { codeHash: resetCodeHash(code), codeLength, channels: [], expiresAt: new Date(Date.now() + 10 * 60_000), requestedAt: new Date(), attempts: 0 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const deliveries = [];
    if (requested.email) deliveries.push(["email", () => sendPasswordResetEmail(user.email, code)]);
    if (requested.sms) deliveries.push(["sms", () => sendPasswordResetSms(phone, code)]);
    const results = await Promise.allSettled(deliveries.map(([, send]) => send()));
    const deliveredChannels = deliveries.filter((_, index) => results[index].status === "fulfilled").map(([name]) => name);
    if (!deliveredChannels.length) {
      await passwordResetModel.deleteOne({ _id: reset._id });
      return res.json({ message: genericResetMessage, deliveryAvailable });
    }
    await passwordResetModel.updateOne({ _id: reset._id }, { $set: { channels: deliveredChannels } });
    return res.json({ message: genericResetMessage, deliveryAvailable: true });
  } catch (error) {
    console.error("Password reset request could not be processed:", error.message);
    return res.json({ message: genericResetMessage, deliveryAvailable });
  }
});

router.post("/reset-password", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const code = String(req.body?.code || "").trim();
  const newPassword = String(req.body?.newPassword || "");
  if (!email || !/^\d{4}$|^\d{6}$/.test(code) || newPassword.length < 10 || newPassword.length > 128) {
    return res.status(400).json({ message: "Enter the 4- or 6-digit code and a new password of 10 to 128 characters." });
  }
  const user = await userModel.findOne({ email });
  const reset = user && await passwordResetModel.findOne({ user: user._id }).select("+codeHash");
  if (!reset || reset.expiresAt <= new Date() || reset.attempts >= 5 || code.length !== (reset.codeLength || 6)) {
    if (reset) await passwordResetModel.deleteOne({ _id: reset._id });
    return res.status(400).json({ message: "The reset code is invalid or expired. Request a new code." });
  }
  const expected = Buffer.from(reset.codeHash, "hex");
  const actual = Buffer.from(resetCodeHash(code), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    const attempts = reset.attempts + 1;
    if (attempts >= 5) await passwordResetModel.deleteOne({ _id: reset._id });
    else await passwordResetModel.updateOne({ _id: reset._id }, { $set: { attempts } });
    return res.status(400).json({ message: attempts >= 5 ? "Too many incorrect codes. Request a new code." : "The reset code is incorrect." });
  }
  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await passwordResetModel.deleteOne({ _id: reset._id });
  return res.json({ message: "Password updated. Sign in with your new password." });
});

// ---- Change password while signed in, confirmed by a one-time code ----
// The code is sent to the user's email and, when an SMS provider (Twilio)
// is configured and the account has a valid international phone number,
// also by SMS to that phone. If SMS is not configured, email alone is used
// and the response says so honestly (smsConfigured / phoneOnFile).
function maskEmail(email) {
  const [name, domain] = String(email || "").split("@");
  if (!name || !domain) return "";
  return `${name.slice(0, 2)}***@${domain}`;
}
function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 4 ? `***${digits.slice(-4)}` : "";
}
async function phoneForUser(user) {
  if (user.phone) return user.phone;
  if (user.role === "parent") return (await schoolGuardianModel.findOne({ user: user._id }).select("phone"))?.phone || "";
  return "";
}

router.post("/change-password/request", authenticate, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  if (!currentPassword || newPassword.length < 10 || newPassword.length > 128) {
    return res.status(400).json({ message: "Enter your current password and a new password of 10 to 128 characters." });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ message: "The new password must be different from the current password." });
  }
  const addressKey = `change:${req.user._id}:${String(req.ip || req.socket?.remoteAddress || "unknown")}`;
  if (!requestAllowed(addressKey)) return res.status(429).json({ message: "Too many requests. Wait a few minutes and try again." });
  try {
    const user = await userModel.findById(req.user._id).select("+password");
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "The current password is incorrect." });
    }
    const existing = await passwordChangeOtpModel.findOne({ user: user._id });
    if (existing && Date.now() - existing.requestedAt.getTime() < 60_000) {
      return res.status(429).json({ message: "A code was just sent. Wait a minute before requesting a new one." });
    }
    const phone = await phoneForUser(user);
    const configured = passwordOtpChannelsConfigured();
    const codeLength = validOtpLength(req.body?.otpLength, defaultOtpLength(user));
    if (user.otpLength !== codeLength) { user.otpLength = codeLength; await user.save(); }
    const code = makeCode(codeLength);
    const pending = await passwordChangeOtpModel.findOneAndUpdate(
      { user: user._id },
      { $set: { codeHash: resetCodeHash(`${user._id}:${code}`), codeLength, newPasswordHash: await bcrypt.hash(newPassword, 12), channels: [], expiresAt: new Date(Date.now() + 10 * 60_000), requestedAt: new Date(), attempts: 0 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const deliveries = [["email", () => sendPasswordOtpEmail(user.email, code, "change")]];
    if (configured.sms && isValidInternationalPhone(phone)) deliveries.push(["sms", () => sendPasswordOtpSms(phone, code, "change")]);
    const results = await Promise.allSettled(deliveries.map(([, send]) => send()));
    const deliveredChannels = deliveries.filter((_, index) => results[index].status === "fulfilled").map(([name]) => name);
    if (!deliveredChannels.length) {
      await passwordChangeOtpModel.deleteOne({ _id: pending._id });
      return res.status(503).json({
        message: "Code delivery is not configured yet. Contact the school administrator.",
        deliveryAvailable: false, smsConfigured: configured.sms,
    emailConfigured: configured.email, phoneOnFile: isValidInternationalPhone(phone),
      });
    }
    await passwordChangeOtpModel.updateOne({ _id: pending._id }, { $set: { channels: deliveredChannels } });
    return res.json({
      message: "A confirmation code has been sent.",
      deliveryAvailable: true,
      channels: deliveredChannels,
      emailHint: deliveredChannels.includes("email") ? maskEmail(user.email) : "",
      phoneHint: deliveredChannels.includes("sms") ? maskPhone(phone) : "",
      smsConfigured: configured.sms,
    emailConfigured: configured.email,
      phoneOnFile: isValidInternationalPhone(phone),
      expiresInMinutes: 10,
      otpLength: codeLength,
    });
  } catch (error) {
    console.error("Password change request could not be processed:", error.message);
    return res.status(500).json({ message: "The code could not be sent. Try again later." });
  }
});

router.post("/change-password/confirm", authenticate, async (req, res) => {
  const code = String(req.body?.code || "").trim();
  if (!/^\d{4}$|^\d{6}$/.test(code)) return res.status(400).json({ message: "Enter the 4- or 6-digit confirmation code." });
  const addressKey = `change-confirm:${req.user._id}:${String(req.ip || req.socket?.remoteAddress || "unknown")}`;
  if (!requestAllowed(addressKey)) return res.status(429).json({ message: "Too many requests. Wait a few minutes and try again." });
  try {
    const pending = await passwordChangeOtpModel.findOne({ user: req.user._id }).select("+codeHash +newPasswordHash");
    if (!pending || pending.expiresAt <= new Date() || pending.attempts >= 5 || code.length !== (pending.codeLength || 6)) {
      if (pending) await passwordChangeOtpModel.deleteOne({ _id: pending._id });
      return res.status(400).json({ message: "The confirmation code is invalid or expired. Request a new code." });
    }
    const expected = Buffer.from(pending.codeHash, "hex");
    const actual = Buffer.from(resetCodeHash(`${req.user._id}:${code}`), "hex");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      const attempts = pending.attempts + 1;
      if (attempts >= 5) await passwordChangeOtpModel.deleteOne({ _id: pending._id });
      else await passwordChangeOtpModel.updateOne({ _id: pending._id }, { $set: { attempts } });
      return res.status(400).json({ message: attempts >= 5 ? "Too many incorrect codes. Request a new code." : "The confirmation code is incorrect." });
    }
    const user = await userModel.findById(req.user._id);
    if (!user) return res.status(401).json({ message: "Unauthorized." });
    user.password = pending.newPasswordHash;
    user.tokenVersion = Number(user.tokenVersion || 0) + 1; // sign out every other session
    await user.save();
    await passwordChangeOtpModel.deleteOne({ _id: pending._id });
    // Fresh token so this device stays signed in; all older tokens are invalid.
    const token = jwt.sign({ sub: user._id.toString(), role: user.role, ver: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "12h", algorithm: "HS256" });
    return res.json({ message: "Password changed. Other sessions have been signed out.", token });
  } catch (error) {
    console.error("Password change confirmation could not be processed:", error.message);
    return res.status(500).json({ message: "The password could not be changed. Try again later." });
  }
});

router.post("/change-password/security-question", authenticate, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  const questionId = String(req.body?.questionId || "");
  const answer = String(req.body?.answer || "");
  if (!currentPassword || newPassword.length < 10 || newPassword.length > 128 || newPassword === currentPassword || !questionIds.has(questionId) || !answer) {
    return res.status(400).json({ message: "Enter your current password, a different new password of 10 to 128 characters, and your security answer." });
  }
  const addressKey = `change-security:${req.user._id}:${String(req.ip || req.socket?.remoteAddress || "unknown")}`;
  if (!requestAllowed(addressKey)) return res.status(429).json({ message: "Too many requests. Wait a few minutes and try again." });
  const user = await userModel.findById(req.user._id).select("+password +securityAnswerHash +securityQuestionAttempts +securityQuestionLockedUntil");
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ message: "The current password is incorrect." });
  }
  if (!(await checkSecurityAnswer(user, questionId, answer))) {
    return res.status(400).json({ message: "The security answer could not be verified." });
  }
  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await passwordChangeOtpModel.deleteOne({ user: user._id });
  const token = jwt.sign({ sub: user._id.toString(), role: user.role, ver: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "12h", algorithm: "HS256" });
  return res.json({ message: "Password changed. Other sessions have been signed out.", token });
});
export default router;

