import { useState } from "react";
import PhotoLightbox from "./PhotoLightbox.jsx";

export default function SchoolBrandBanner() {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const schoolName = lang === "ar" ? "مدرسة الروضة المحمدية الدولية" : "Al Rawda Al Muhammadiyah International School";
  const [campusPhoto, setCampusPhoto] = useState(true);
  const [boyPhoto, setBoyPhoto] = useState(true);
  const [girlPhoto, setGirlPhoto] = useState(true);
  const [zoomPhoto, setZoomPhoto] = useState(null);

  return (
    <section className="school-brand-banner" aria-label={schoolName}>
      {campusPhoto && <img className="school-campus-photo" src="/school/school-campus.jpg" alt={lang === "ar" ? "حرم المدرسة" : "School campus"} onError={() => setCampusPhoto(false)} />}
      <div className="school-brand-shade" />
      <div className="school-brand-copy">
        <h1 className="sr-only" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>{schoolName}</h1>
      </div>
      <div className="school-student-portraits">
        {boyPhoto && <button type="button" className="hero-student-btn student-right" onClick={() => setZoomPhoto("/school/student-boy.png")} aria-label={lang === "ar" ? "عرض صورة الطالب بحجم كبير" : "View student photo large"} title={lang === "ar" ? "اضغط لعرض الصورة بحجم كبير" : "Click to view photo large"}><img src="/school/student-boy.png" alt={lang === "ar" ? "طالب" : "Student"} decoding="async" onError={() => setBoyPhoto(false)} /></button>}
        {girlPhoto && <button type="button" className="hero-student-btn student-left" onClick={() => setZoomPhoto("/school/student-girl.png")} aria-label={lang === "ar" ? "عرض صورة الطالبة بحجم كبير" : "View student photo large"} title={lang === "ar" ? "اضغط لعرض الصورة بحجم كبير" : "Click to view photo large"}><img src="/school/student-girl.png" alt={lang === "ar" ? "طالبة" : "Student"} decoding="async" onError={() => setGirlPhoto(false)} /></button>}
      </div>
      {zoomPhoto && <PhotoLightbox src={zoomPhoto} alt={lang === "ar" ? "طالب من طلاب المدرسة" : "School student"} isArabic={lang === "ar"} onClose={() => setZoomPhoto(null)} />}
    </section>
  );
}
