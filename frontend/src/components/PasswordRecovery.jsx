import { useEffect, useState } from "react";
import api from "../api/axiosClient.js";

const FALLBACK_QUESTIONS = [
  { id: "birth_date", ar: "ما تاريخ ميلادك؟", en: "What is your date of birth?" },
  { id: "pet_name", ar: "ما اسم حيوان ربيته؟", en: "What was the name of a pet you raised?" },
  { id: "country_visited", ar: "ما أول دولة زرتها؟", en: "What was the first country you visited?" },
  { id: "loved_one", ar: "ما اسم شخص عزيز عليك؟", en: "What is the name of a loved one?" },
  { id: "mother_name", ar: "ما اسم والدتك؟", en: "What is your mother's name?" },
  { id: "birth_city", ar: "في أي مدينة وُلدت؟", en: "In which city were you born?" },
  { id: "first_school", ar: "ما اسم أول مدرسة التحقت بها؟", en: "What was your first school?" },
  { id: "favorite_teacher", ar: "ما اسم معلمك المفضل؟", en: "What is your favourite teacher's name?" },
];

export default function PasswordRecovery({ language = "ar", email: initialEmail = "", onBack, onComplete }) {
  const isArabic = String(language || "ar").toLowerCase().startsWith("ar");
  const t = (ar, en) => (isArabic ? ar : en);
  const [step, setStep] = useState("request");
  const [email, setEmail] = useState(initialEmail);
  const [channel, setChannel] = useState("both");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [questions, setQuestions] = useState(FALLBACK_QUESTIONS);
  const [questionId, setQuestionId] = useState(FALLBACK_QUESTIONS[0].id);
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/auth/security-questions").then(({ data }) => {
      if (Array.isArray(data.questions) && data.questions.length) {
        setQuestions(data.questions);
        setQuestionId(data.questions[0].id);
      }
    }).catch(() => {});
  }, []);

  function passwordsOk() {
    if (password.length < 10 || password.length > 128) {
      setError(t("كلمة المرور الجديدة يجب أن تكون من 10 إلى 128 حرفًا.", "The new password must be 10 to 128 characters."));
      return false;
    }
    if (password !== confirmPassword) {
      setError(t("كلمتا المرور غير متطابقتين.", "The passwords do not match."));
      return false;
    }
    return true;
  }

  async function requestCode(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email, channel });
      if (!data.deliveryAvailable) {
        setError(t("خدمة إرسال البريد أو الرسائل النصية لم تُفعَّل بعد. جرّب سؤال الأمان إن كنت أعددته، أو تواصل مع إدارة المدرسة.", "Email/SMS delivery is not configured yet. Try your security question if you set one, or contact the school administrator."));
        return;
      }
      setStep("reset");
      setNotice(t("إذا كان البريد مرتبطًا بحساب، فسيصلك رمز التحقق (4 أو 6 أرقام حسب إعدادك) على بريدك المسجل ورسالة نصية على هاتفك المسجل إن كانت خدمة الرسائل مفعّلة. تفقّد مجلد الرسائل غير المرغوب فيها أيضًا.", "If this email belongs to an account, a 4- or 6-digit code (per your setting) will be sent to your registered email and by SMS to your registered phone if SMS is enabled. Check spam as well."));
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر طلب رمز الاستعادة.", "Could not request a reset code."));
    } finally { setBusy(false); }
  }

  async function resetPassword(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    if (!passwordsOk()) { setBusy(false); return; }
    try {
      await api.post("/auth/reset-password", { email, code, newPassword: password });
      onComplete(email);
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تغيير كلمة المرور.", "Could not reset the password."));
    } finally { setBusy(false); }
  }

  async function resetBySecurityQuestion(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    if (!passwordsOk()) { setBusy(false); return; }
    try {
      await api.post("/auth/reset-password/security-question", { email, questionId, answer, newPassword: password });
      onComplete(email);
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر التحقق من إجابة سؤال الأمان.", "Could not verify the security answer."));
    } finally { setBusy(false); }
  }

  const passwordFields = <>
    <label>{t("كلمة المرور الجديدة (10 أحرف على الأقل)", "New password (at least 10 characters)")}<input type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
    <label>{t("تأكيد كلمة المرور", "Confirm password")}<input type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
  </>;

  return <section>
    <h2>{t("استعادة كلمة المرور", "Reset password")}</h2>
    <p>{t("اختر طريقة التحقق: رمز يصلك على البريد والهاتف المسجلين، أو سؤال الأمان الذي أعددته من قبل.", "Choose verification: a code to your registered email and phone, or the security question you set earlier.")}</p>
    {step === "request" && <form onSubmit={requestCode} style={{ display: "grid", gap: 12 }}>
      <label>{t("البريد الإلكتروني للحساب", "Account email")}<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label>{t("إرسال الرمز عبر", "Send code by")}<select value={channel} onChange={(event) => setChannel(event.target.value)}>
        <option value="both">{t("البريد الإلكتروني ورسالة نصية على الهاتف", "Email and SMS to phone")}</option>
        <option value="email">{t("البريد الإلكتروني فقط", "Email only")}</option>
        <option value="sms">{t("رسالة نصية (SMS) فقط", "SMS only")}</option>
      </select></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? t("جارٍ الإرسال...", "Sending...") : t("إرسال رمز التحقق", "Send verification code")}</button>
      <button type="button" disabled={busy} onClick={() => { setStep("security"); setError(""); setNotice(""); }}>{t("استخدم سؤال الأمان بدلًا من الرمز", "Use my security question instead")}</button>
    </form>}
    {step === "reset" && <form onSubmit={resetPassword} style={{ display: "grid", gap: 12 }}>
      <label>{t("رمز التحقق (4 أو 6 أرقام حسب إعدادك)", "Verification code (4 or 6 digits, per your setting)")}<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4}|[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></label>
      {passwordFields}
      {notice && <p role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? t("جارٍ الحفظ...", "Saving...") : t("تغيير كلمة المرور", "Reset password")}</button>
      <button type="button" onClick={() => { setStep("request"); setError(""); setNotice(""); }} disabled={busy}>{t("إرسال رمز جديد", "Send a new code")}</button>
    </form>}
    {step === "security" && <form onSubmit={resetBySecurityQuestion} style={{ display: "grid", gap: 12 }}>
      <label>{t("البريد الإلكتروني للحساب", "Account email")}<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label>{t("سؤال الأمان الذي اخترته", "Your chosen security question")}<select value={questionId} onChange={(event) => setQuestionId(event.target.value)}>
        {questions.map((q) => <option key={q.id} value={q.id}>{isArabic ? q.ar : q.en}</option>)}
      </select></label>
      <label>{t("إجابتك", "Your answer")}<input required autoComplete="off" maxLength={100} value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
      {passwordFields}
      <small>{t("خمس إجابات خاطئة تقفل هذا الخيار لمدة ساعة. إن لم تكن أعددت سؤال أمان من قبل، استخدم رمز البريد والهاتف.", "Five wrong answers lock this option for one hour. If you never set a security question, use the email/SMS code.")}</small>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? t("جارٍ التحقق...", "Verifying...") : t("تحقق وتغيير كلمة المرور", "Verify and reset password")}</button>
      <button type="button" disabled={busy} onClick={() => { setStep("request"); setError(""); }}>{t("العودة لرمز البريد والهاتف", "Back to email/SMS code")}</button>
    </form>}
    <button type="button" onClick={onBack} disabled={busy} style={{ marginTop: 12 }}>{t("العودة إلى تسجيل الدخول", "Back to sign in")}</button>
  </section>;
}
