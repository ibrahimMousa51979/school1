import { sendEmail } from "./emailService.js";

// One-time-code delivery for password reset (forgot password) and password
// change (signed-in user). Email goes through Resend when configured,
// otherwise through SMTP (emailService). SMS goes through Twilio and only
// works when a Twilio account is configured; nothing is faked when it is not.
const resendReady = () => Boolean(process.env.RESEND_API_KEY && process.env.PASSWORD_RESET_FROM);
const smtpReady = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
const emailReady = () => resendReady() || smtpReady();
const smsReady = () => Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && (process.env.TWILIO_FROM || process.env.TWILIO_MESSAGING_SERVICE_SID));
export const passwordOtpChannelsConfigured = () => ({ email: emailReady(), sms: smsReady() });
export const passwordResetChannelsReady = ({ email = false, sms = false } = {}) => (email && emailReady()) || (sms && smsReady());

function otpTexts(code, purpose) {
  const change = purpose === "change";
  return {
    subject: change ? "رمز تأكيد تغيير كلمة المرور - المدرسة / School password change code" : "رمز استعادة كلمة المرور - المدرسة / School password reset code",
    text: change
      ? `رمز تأكيد تغيير كلمة المرور هو ${code}، وينتهي خلال 10 دقائق. إذا لم تطلب هذا، تجاهل الرسالة ولا تشارك الرمز مع أي شخص.\nYour school password change confirmation code is ${code}. It expires in 10 minutes. If you did not request this, ignore this message and do not share the code.`
      : `رمز استعادة كلمة المرور هو ${code}، وينتهي خلال 10 دقائق. إذا لم تطلب هذا، تجاهل الرسالة ولا تشارك الرمز مع أي شخص.\nYour school password reset code is ${code}. It expires in 10 minutes. If you did not request this, ignore this message and do not share the code.`,
    sms: change
      ? `School password change code: ${code}. Expires in 10 minutes. Do not share it.`
      : `School password reset code: ${code}. Expires in 10 minutes. Do not share it.`,
  };
}

export async function sendPasswordOtpEmail(to, code, purpose = "reset") {
  if (!emailReady()) throw new Error("Email delivery is not configured.");
  const { subject, text } = otpTexts(code, purpose);
  const html = `<p>${text.split("\n")[0]}</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>${text.split("\n")[1]}</p>`;
  if (resendReady()) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.PASSWORD_RESET_FROM, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
    return;
  }
  const result = await sendEmail({ to, subject, html, text });
  if (!result.success) throw new Error("SMTP email delivery failed.");
}

export const sendPasswordResetEmail = (to, code) => sendPasswordOtpEmail(to, code, "reset");

function toE164(value) {
  const raw = String(value || "").trim().replace(/[\s().-]/g, "");
  const normalized = raw.startsWith("00") ? `+${raw.slice(2)}` : raw;
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : "";
}
export const isValidInternationalPhone = (value) => Boolean(toE164(value));

export async function sendPasswordOtpSms(to, code, purpose = "reset") {
  if (!smsReady()) throw new Error("SMS delivery is not configured.");
  const recipient = toE164(to);
  if (!recipient) throw new Error("The account has no valid international phone number.");
  const account = encodeURIComponent(process.env.TWILIO_ACCOUNT_SID);
  const form = new URLSearchParams({ To: recipient, Body: otpTexts(code, purpose).sms });
  if (process.env.TWILIO_MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", process.env.TWILIO_MESSAGING_SERVICE_SID);
  else form.set("From", process.env.TWILIO_FROM);
  const credentials = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`SMS provider returned ${response.status}.`);
}

export const sendPasswordResetSms = (to, code) => sendPasswordOtpSms(to, code, "reset");
