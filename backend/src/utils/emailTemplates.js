// Simple bilingual email templates used by emailService.js.
const wrap = (title, body) => ({
  html: `<div style="font-family:sans-serif"><h2>${title}</h2>${body}</div>`,
  text: `${title}\n${body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`,
});

export const emailTemplates = {
  passwordReset: ({ code, language = "ar" }) =>
    language === "ar"
      ? wrap("إعادة تعيين كلمة المرور", `<p>كود إعادة التعيين: <strong>${code}</strong></p><p>ينتهي خلال 10 دقائق. إذا لم تطلب ذلك تجاهل الرسالة.</p>`)
      : wrap("Password reset", `<p>Your reset code: <strong>${code}</strong></p><p>It expires in 10 minutes. If you did not request this, ignore this message.</p>`),
  announcement: ({ announcement, language = "ar" }) =>
    wrap(announcement.title || (language === "ar" ? "إعلان مدرسي" : "School announcement"),
      `<p>${announcement.body || announcement.description || ""}</p>`),
  paymentReminder: ({ invoice, language = "ar" }) =>
    language === "ar"
      ? wrap("تذكير بسداد الفاتورة", `<p>الفاتورة ${invoice.invoiceNumber}: المبلغ ${invoice.amount} ${invoice.currency || "AED"}، المدفوع ${invoice.paidAmount || 0}.</p>`)
      : wrap("Payment reminder", `<p>Invoice ${invoice.invoiceNumber}: amount ${invoice.amount} ${invoice.currency || "AED"}, paid ${invoice.paidAmount || 0}.</p>`),
  welcome: ({ name, role, language = "ar" }) =>
    language === "ar"
      ? wrap("مرحباً بك", `<p>مرحباً ${name}، تم إنشاء حسابك بدور ${role}.</p>`)
      : wrap("Welcome", `<p>Hello ${name}, your account was created with role ${role}.</p>`),
};
