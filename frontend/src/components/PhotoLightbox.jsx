import { useEffect } from "react";
import { X } from "lucide-react";

/** Full-screen photo viewer: shows the image large, at its natural
 *  resolution, without cropping (object-fit: contain). */
export default function PhotoLightbox({ src, alt = "", caption = "", isArabic = true, onClose }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", esc);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!src) return null;
  return (
    <div
      className="photo-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={alt || (isArabic ? "عرض الصورة بحجم كبير" : "View photo large")}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <button
        type="button"
        className="photo-lightbox-close"
        onClick={onClose}
        aria-label={isArabic ? "إغلاق الصورة" : "Close photo"}
        autoFocus
      >
        <X size={26} />
      </button>
      <figure className="photo-lightbox-figure">
        <img src={src} alt={alt} decoding="async" />
        {caption ? <figcaption>{caption}</figcaption> : null}
      </figure>
    </div>
  );
}
