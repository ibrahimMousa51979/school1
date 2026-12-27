import nodemailer from "nodemailer";
import { emailTemplates } from "./emailTemplates.js";

export const createEmailTransporter = () => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: true,
    },
  });

  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.SMTP_FROM || `"Al Rawda School" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text: text || "",
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Email sending error:", error.message);
    return { success: false, error: error.message };
  }
};

export const sendPasswordResetEmail = async ({ email, code, language = "ar" }) => {
  const template = emailTemplates.passwordReset({ code, language });

  return await sendEmail({
    to: email,
    subject: language === "ar" ? "إعادة تعيين كلمة المرور - مدرسة الروضة المحمدية" : "Password Reset - Al Rawda School",
    html: template.html,
    text: template.text,
  });
};

export const sendAnnouncementEmail = async ({ to, announcement, language = "ar" }) => {
  const template = emailTemplates.announcement({ announcement, language });

  return await sendEmail({
    to,
    subject: language === "ar"
      ? `إعلان مدرسي: ${announcement.title}`
      : `School Announcement: ${announcement.title}`,
    html: template.html,
    text: template.text,
  });
};

export const sendPaymentReminderEmail = async ({ to, invoice, language = "ar" }) => {
  const template = emailTemplates.paymentReminder({ invoice, language });

  return await sendEmail({
    to,
    subject: language === "ar"
      ? `تذكير بسداد الفاتورة المدرسية - ${invoice.invoiceNumber}`
      : `Payment Reminder - Invoice ${invoice.invoiceNumber}`,
    html: template.html,
    text: template.text,
  });
};

export const sendWelcomeEmail = async ({ to, name, role, language = "ar" }) => {
  const template = emailTemplates.welcome({ name, role, language });

  return await sendEmail({
    to,
    subject: language === "ar" ? "مرحباً بك في مدرسة الروضة المحمدية" : "Welcome to Al Rawda School",
    html: template.html,
    text: template.text,
  });
};
