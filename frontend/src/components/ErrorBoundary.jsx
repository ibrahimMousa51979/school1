import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("School portal render error:", error, info.componentStack);
  }

  render() {
    const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
    if (this.state.error) {
      return (
        <main dir={lang === "ar" ? "rtl" : "ltr"} style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f3f7fa", color: "#17364b", fontFamily: "Segoe UI, sans-serif" }}>
          <section style={{ width: "min(680px, 100%)", padding: 24, borderRadius: 14, background: "#fff", boxShadow: "0 12px 35px #14385018" }}>
            <h1 style={{ marginTop: 0 }}>{lang === "ar" ? "تعذّر عرض صفحة المدرسة." : "The school page could not be displayed."}</h1>
            <p>{lang === "ar" ? "أعد تحميل الصفحة. إذا عادت هذه الرسالة، أرسل نص الخطأ أدناه." : "Reload the page. If this message returns, send the error text below."}</p>
            <pre dir="ltr" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 12, borderRadius: 8, background: "#f6f8fa" }}>{String(this.state.error.message || this.state.error)}</pre>
            <button type="button" onClick={() => window.location.reload()} style={{ padding: "10px 16px", border: 0, borderRadius: 8, background: "#123348", color: "#fff", cursor: "pointer" }}>{lang === "ar" ? "إعادة تحميل الصفحة" : "Reload page"}</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
