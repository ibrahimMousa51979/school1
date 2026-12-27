import { Mail, MessageCircle, Phone } from "lucide-react";

// Normalize a phone number for tel: and wa.me links.
// "+971 50 584 0457" -> "971505840457"; "00971..." -> "971...";
// a UAE local mobile "0505840457" -> "971505840457" (school is in the UAE).
export function normalizePhone(value) {
  let digits = String(value || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^05\d{8}$/.test(digits)) digits = `971${digits.slice(1)}`;
  return digits;
}

export function EmailLink({ email, language }) {
  const value = String(email || "").trim();
  if (!value) return "—";
  const ar = language === "ar";
  return (
    <a
      className="contact-link"
      href={`mailto:${value}`}
      title={ar ? `إرسال بريد إلكتروني إلى ${value}` : `Send email to ${value}`}
      onClick={(e) => e.stopPropagation()}
    >
      <Mail size={14} aria-hidden="true" />
      <span dir="ltr">{value}</span>
    </a>
  );
}

// Phone number as a tel: link, plus a WhatsApp icon link opening wa.me.
export function PhoneLinks({ phone, language }) {
  const value = String(phone || "").trim();
  if (!value) return "—";
  const digits = normalizePhone(value);
  const ar = language === "ar";
  return (
    <span className="contact-links">
      <a
        className="contact-link"
        href={`tel:+${digits}`}
        title={ar ? `الاتصال بـ ${value}` : `Call ${value}`}
        onClick={(e) => e.stopPropagation()}
      >
        <Phone size={14} aria-hidden="true" />
        <span dir="ltr">{value}</span>
      </a>
      {digits.length >= 8 && (
        <a
          className="contact-link whatsapp-link"
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noreferrer"
          title={ar ? `مراسلة ${value} على واتساب` : `Message ${value} on WhatsApp`}
          aria-label={ar ? "واتساب" : "WhatsApp"}
          onClick={(e) => e.stopPropagation()}
        >
          <MessageCircle size={15} aria-hidden="true" />
        </a>
      )}
    </span>
  );
}
