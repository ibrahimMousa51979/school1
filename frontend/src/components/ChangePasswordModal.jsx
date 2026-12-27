import { useEffect, useState } from "react";
import { KeyRound, ShieldQuestion } from "lucide-react";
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

// Change password while signed in, confirmed by a code sent to the
// registered email AND by SMS to the registered phone (when SMS is
// configured), or by the user's security question. Also hosts the
// security settings: choose a question + answer and code length (4/6).
export default function ChangePasswordModal({ language = "ar", onClose }) {
  const isArabic = String(language || "ar").toLowerCase().startsWith("ar");
  const t = (ar, en) => (isArabic ? ar : en);
  const [tab, setTab] = useState("change");
  const [step, setStep] = useState("passwords");
  const [method, setMethod] = useState("otp");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [otpLength, setOtpLength] = useState(6);
  const [delivery, setDelivery] = useState(null);
  const [questions, setQuestions] = useState(FALLBACK_QUESTIONS);
  const [questionId, setQuestionId] = useState(FALLBACK_QUESTIONS[0].id);
  const [answer, setAnswer] = useState("");
  const [settings, setSettings] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/auth/security-questions").then(({ data }) => {
      if (Array.isArray(data.questions) && data.questions.length) setQuestions(data.questions);
    }).catch(() => {});
    api.get("/auth/security-settings").then(({ data }) => {
      setSettings(data);
      if (data.otpLength === 4 || data.otpLength === 6) setOtpLength(data.otpLength);
      if (data.securityQuestionId) setQuestionId(data.securityQuestionId);
    }).catch(() => {});
  }, []);

  function passwordsOk() {
    if (newPassword.length < 10 || newPassword.length > 128) {
      setError(t("كلمة المرور الجديدة يجب أن تكون من 10 إلى 128 حرفًا.", "The new password must be 10 to 128 characters."));
      return false;
    }
    if (newPassword === currentPassword) {
      setError(t("كلمة المرور الجديدة يجب أن تختلف عن الحالية.", "The new password must be different from the current one."));
      return false;
    }
    if (newPassword !== confirmPassword) {
      setError(t("كلمتا المرور الجديدتان غير متطابقتين.", "The new passwords do not match."));
      return false;
    }
    return true;
  }

  async function requestCode(event) {
    event?.preventDefault();
    setError(""); setNotice("");
    if (!passwordsOk()) return;
    setBusy(true);
    try {
      if (method === "security") {
        const { data } = await api.post("/auth/change-password/security-question", { currentPassword, newPassword, questionId, answer });
        if (data.token) localStorage.setItem("school_token", data.token);
        setStep("done");
        setNotice(t("تم تغيير كلمة المرور بنجاح، وتم تسجيل الخروج من كل الجلسات الأخرى.", "Password changed successfully. All other sessions have been signed out."));
        return;
      }
      const { data } = await api.post("/auth/change-password/request", { currentPassword, newPassword, otpLength });
      setDelivery(data);
      if (data.otpLength === 4 || data.otpLength === 6) setOtpLength(data.otpLength);
      setStep("code");
      const sentTo = [];
      if (data.channels?.includes("email")) sentTo.push(t(`البريد المسجل ${data.emailHint || ""}`, `registered email ${data.emailHint || ""}`));
      if (data.channels?.includes("sms")) sentTo.push(t(`رسالة نصية إلى الهاتف المسجل ${data.phoneHint || ""}`, `SMS to registered phone ${data.phoneHint || ""}`));
      setNotice(t(`أُرسل رمز التأكيد إلى ${sentTo.join(" و")}، وينتهي خلال 10 دقائق.`, `The confirmation code was sent to ${sentTo.join(" and ")} and expires in 10 minutes.`));
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر إرسال رمز التأكيد.", "Could not send the confirmation code."));
    } finally { setBusy(false); }
  }

  async function confirmCode(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/auth/change-password/confirm", { code });
      if (data.token) localStorage.setItem("school_token", data.token);
      setStep("done");
      setNotice(t("تم تغيير كلمة المرور بنجاح، وتم تسجيل الخروج من كل الجلسات الأخرى.", "Password changed successfully. All other sessions have been signed out."));
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تأكيد الرمز.", "Could not confirm the code."));
    } finally { setBusy(false); }
  }

  async function saveSettings(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.put("/auth/security-settings", { currentPassword, questionId, answer, otpLength });
      setSettings((old) => ({ ...(old || {}), hasSecurityQuestion: true, securityQuestionId: data.securityQuestionId, otpLength: data.otpLength }));
      setAnswer("");
      setNotice(t("تم حفظ إعدادات الأمان: سؤال الأمان وطول رمز التحقق.", "Security settings saved: security question and code length."));
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر حفظ إعدادات الأمان.", "Could not save security settings."));
    } finally { setBusy(false); }
  }

  const questionSelect = <label>{t("سؤال الأمان", "Security question")}<select value={questionId} onChange={(e) => setQuestionId(e.target.value)}>
    {questions.map((q) => <option key={q.id} value={q.id}>{isArabic ? q.ar : q.en}</option>)}
  </select></label>;

  return <div className="modal" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
    <div className="login-card" role="dialog" aria-modal="true" aria-label={t("تغيير كلمة المرور وإعدادات الأمان", "Change password and security settings")}>
      <button type="button" className="close" onClick={onClose} disabled={busy} aria-label={t("إغلاق", "Close")}>×</button>
      {tab === "change" ? <KeyRound size={34} /> : <ShieldQuestion size={34} />}
      <h2>{tab === "change" ? t("تغيير كلمة المرور", "Change password") : t("إعدادات الأمان", "Security settings")}</h2>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" disabled={busy} onClick={() => { setTab("change"); setError(""); setNotice(""); }} style={{ flex: 1, fontWeight: tab === "change" ? 800 : 400 }}>{t("تغيير كلمة المرور", "Change password")}</button>
        <button type="button" disabled={busy} onClick={() => { setTab("settings"); setError(""); setNotice(""); }} style={{ flex: 1, fontWeight: tab === "settings" ? 800 : 400 }}>{t("سؤال الأمان وطول الرمز", "Security question & code length")}</button>
      </div>

      {tab === "settings" && <form onSubmit={saveSettings} style={{ display: "grid", gap: 12 }}>
        <p>{settings?.hasSecurityQuestion
          ? t("لديك سؤال أمان معدّ بالفعل. يمكنك تغييره أو تغيير طول الرمز هنا.", "You already have a security question. You can change it or the code length here.")
          : t("اختر سؤال أمان وإجابة لا يعرفها غيرك، لتستعيد حسابك إن نسيت كلمة المرور.", "Choose a security question and an answer only you know, to recover your account if you forget your password.")}</p>
        {questionSelect}
        <label>{t("إجابتك (تُحفظ مشفرة ولا تظهر لأحد)", "Your answer (stored hashed, never shown)")}<input required autoComplete="off" minLength={3} maxLength={100} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
        <label>{t("طول رمز التحقق OTP", "OTP code length")}<select value={otpLength} onChange={(e) => setOtpLength(Number(e.target.value))}>
          <option value={6}>{t("6 أرقام (الأكثر أمانًا، موصى به)", "6 digits (safer, recommended)")}</option>
          <option value={4}>{t("4 أرقام", "4 digits")}</option>
        </select></label>
        <label>{t("كلمة المرور الحالية للتأكيد", "Current password to confirm")}<input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
        <small>{t("اختر إجابة يصعب تخمينها، وتجنب المعلومات المنشورة عنك. خمس إجابات خاطئة تقفل خيار سؤال الأمان ساعة.", "Pick an answer that is hard to guess and not public about you. Five wrong answers lock the security-question option for one hour.")}</small>
        {notice && <p role="status">{notice}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? t("جارٍ الحفظ...", "Saving...") : t("حفظ إعدادات الأمان", "Save security settings")}</button>
      </form>}

      {tab === "change" && step === "passwords" && <form onSubmit={requestCode} style={{ display: "grid", gap: 12 }}>
        <p>{t("اكتب كلمة المرور الحالية والجديدة، واختر التحقق برمز يصلك على البريد المسجل ورسالة نصية على الهاتف المسجل، أو بسؤال الأمان.", "Enter your current and new password, then verify by a code to your registered email and SMS to your registered phone, or by your security question.")}</p>
        <label>{t("كلمة المرور الحالية", "Current password")}<input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
        <label>{t("كلمة المرور الجديدة (10 أحرف على الأقل)", "New password (at least 10 characters)")}<input type="password" required autoComplete="new-password" minLength={10} maxLength={128} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
        <label>{t("تأكيد كلمة المرور الجديدة", "Confirm new password")}<input type="password" required autoComplete="new-password" minLength={10} maxLength={128} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></label>
        <label>{t("طريقة التحقق", "Verification method")}<select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="otp">{t("رمز OTP على البريد والهاتف المسجلين", "OTP code to registered email and phone")}</option>
          <option value="security" disabled={!settings?.hasSecurityQuestion}>{t("سؤال الأمان", "Security question")}{settings && !settings.hasSecurityQuestion ? t(" (غير معدّ بعد)", " (not set yet)") : ""}</option>
        </select></label>
        {method === "otp" && <label>{t("طول رمز التحقق", "Code length")}<select value={otpLength} onChange={(e) => setOtpLength(Number(e.target.value))}>
          <option value={6}>{t("6 أرقام (موصى به)", "6 digits (recommended)")}</option>
          <option value={4}>{t("4 أرقام", "4 digits")}</option>
        </select></label>}
        {method === "security" && <>
          {questionSelect}
          <label>{t("إجابة سؤال الأمان", "Security answer")}<input required autoComplete="off" maxLength={100} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
        </>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? t("جارٍ التنفيذ...", "Working...") : method === "security" ? t("تحقق وتغيير كلمة المرور", "Verify and change password") : t("إرسال رمز التأكيد", "Send confirmation code")}</button>
      </form>}

      {tab === "change" && step === "code" && <form onSubmit={confirmCode} style={{ display: "grid", gap: 12 }}>
        {notice && <p role="status">{notice}</p>}
        {delivery && !delivery.channels?.includes("sms") && <p><small>{delivery.smsConfigured
          ? t("لم تُرسل رسالة نصية لأن رقم هاتفك غير مسجل بصيغة دولية صحيحة في حسابك. تواصل مع الإدارة لتحديثه.", "No SMS was sent because your phone number is not saved in valid international format. Ask the administration to update it.")
          : t("خدمة الرسائل النصية غير مفعّلة بعد في النظام، لذا أُرسل الرمز بالبريد الإلكتروني فقط. تفعيلها يحتاج حساب مزود رسائل في إعدادات الخادم.", "SMS is not enabled in the system yet, so the code was sent by email only. Enabling it needs an SMS provider account in the server settings.")}</small></p>}
        <label>{t(`رمز التأكيد المكوّن من ${otpLength} أرقام`, `${otpLength}-digit confirmation code`)}<input inputMode="numeric" autoComplete="one-time-code" pattern={`[0-9]{${otpLength}}`} maxLength={otpLength} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, otpLength))} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? t("جارٍ التأكيد...", "Confirming...") : t("تأكيد وتغيير كلمة المرور", "Confirm and change password")}</button>
        <button type="button" disabled={busy} onClick={() => { setCode(""); requestCode(); }}>{t("إرسال رمز جديد", "Send a new code")}</button>
      </form>}

      {tab === "change" && step === "done" && <div style={{ display: "grid", gap: 12 }}>
        {notice && <p role="status">{notice}</p>}
        <button className="primary" onClick={onClose}>{t("تم", "Done")}</button>
      </div>}
    </div>
  </div>;
}
