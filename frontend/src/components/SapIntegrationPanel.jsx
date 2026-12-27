import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axiosClient";

// SAP Business One panel. Honest status: "configured" only means the .env
// values exist and look valid; a live connection is claimed only after the
// "Test SAP connection" login actually succeeds on the SAP server.
export default function SapIntegrationPanel({ transactions = [], onRefresh }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const t = (a, e) => (lang === "ar" ? a : e);
  const locale = lang === "ar" ? "ar-AE" : "en-US";
  const [status, setStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const exportsById = useMemo(
    () => new Map((status?.exports || []).map((item) => [item.transactionId, item])),
    [status],
  );
  const pending = transactions.filter(
    (item) => item.status === "posted" && exportsById.get(item._id)?.status !== "synced",
  );

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const { data } = await api.get("/school/sap/status");
      setStatus(data);
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل حالة SAP.", "Could not load SAP status."));
    } finally {
      setLoadingStatus(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  async function testConnection() {
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/school/sap/test");
      setNotice(data.message || t("نجح الاتصال بـ SAP.", "SAP connection succeeded."));
      await loadStatus();
    } catch (e) {
      setError(e.response?.data?.message || t("فشل الاتصال بـ SAP.", "SAP connection failed."));
    } finally { setBusy(false); }
  }

  async function exportSelected() {
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/school/sap/export-transactions", { transactionIds: selected });
      setNotice(t(
        `اكتمل التصدير: تم إرسال ${data.synced}، وفشل ${data.failed}.`,
        `Export completed: ${data.synced} sent, ${data.failed} failed.`,
      ));
      setSelected([]);
      await Promise.all([loadStatus(), onRefresh?.()]);
      const failures = (data.results || []).filter((item) => item.status === "failed");
      if (failures.length) {
        setError(failures.map((item) => `${item.reference || item.transactionId}: ${item.message}`).join(" | "));
      }
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تصدير المعاملات إلى SAP.", "Could not export transactions to SAP."));
    } finally { setBusy(false); }
  }

  const toggle = (id) => setSelected((current) =>
    current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const kindLabel = (value) => ({ income: t("إيراد", "Income"), expense: t("مصروف", "Expense") }[value] || value);
  const headers = t(
    ["تحديد", "المرجع", "التاريخ", "النوع", "الوصف", "المبلغ", "حالة SAP"],
    ["Select", "Reference", "Date", "Type", "Description", "Amount", "SAP status"],
  );
  const configured = Boolean(status?.configured);

  return (
    <section className="form-card sap-panel">
      <div>
        <h3>SAP Business One</h3>
        <p>{t(
          "الاتصال عبر SAP Business One Service Layer وتصدير المعاملات المالية المحددة كقيود يومية متوازنة. لن يعمل التصدير فعليًا إلا بعد إدخال بيانات خادم SAP الحقيقية في ملف .env ونجاح اختبار الاتصال.",
          "Connect through SAP Business One Service Layer and export selected finance transactions as balanced journal entries. Export only works for real after the actual SAP server details are in the .env file and the connection test succeeds.",
        )}</p>
      </div>

      <div className="sap-status-row">
        <span className={configured ? "sap-badge ok" : "sap-badge warn"}>
          {loadingStatus
            ? t("جارٍ فحص الإعدادات...", "Checking configuration...")
            : configured
              ? t("مُعدّ — لم يُختبر الاتصال بعد", "Configured — not tested yet")
              : t("غير مُعدّ", "Not configured")}
        </span>
        <span>{t("تم تصديرها بنجاح:", "Successfully exported:")} <strong>{status?.syncedCount ?? 0}</strong></span>
        <span>{t("فشل تصديرها:", "Failed exports:")} <strong>{status?.failedCount ?? 0}</strong></span>
        {status?.serviceLayerOrigin && (
          <span dir="ltr">{status.serviceLayerOrigin}</span>
        )}
        <button type="button" className="btn btn-secondary" disabled={busy || loadingStatus} onClick={loadStatus}>
          {t("تحديث الحالة", "Refresh")}
        </button>
      </div>

      {!loadingStatus && !configured && (
        <div className="sap-config-help">
          <p>{t(
            "لتفعيل SAP، أضف هذه القيم إلى ملف .env في خادم المدرسة (انظر backend/.env.sap.example)، ثم أعد تشغيل الخادم:",
            "To enable SAP, add these values to the school backend .env file (see backend/.env.sap.example), then restart the backend:",
          )}</p>
          {(status?.missingSettings || []).length > 0 && (
            <p>{t("قيم ناقصة:", "Missing values:")} <code dir="ltr">{status.missingSettings.join(", ")}</code></p>
          )}
          {(status?.invalidSettings || []).map((item) => (
            <p key={item.key} role="alert">
              <code dir="ltr">{item.key}</code> — {item.reason}
            </p>
          ))}
          <p>{t(
            "احتفظ بكلمة مرور SAP على الخادم فقط، ولا ترسلها لأي شخص. تأكد من رموز الحسابات مع محاسب المدرسة قبل أول تصدير.",
            "Keep the SAP password on the server only and never share it. Confirm the account codes with the school's accountant before the first export.",
          )}</p>
        </div>
      )}
      {status?.databaseError && <p role="alert" className="sap-error">{status.databaseError}</p>}

      <div className="sap-actions">
        <button type="button" className="btn btn-secondary" disabled={busy || !configured} onClick={testConnection}>
          {busy ? t("يرجى الانتظار...", "Please wait...") : t("اختبار اتصال SAP", "Test SAP connection")}
        </button>
        <button type="button" className="btn" disabled={busy || !selected.length || !configured} onClick={exportSelected}>
          {t("تصدير المحددة", "Export selected")} ({selected.length})
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy || !pending.length}
          onClick={() => setSelected(pending.map((item) => item._id))}>
          {t("تحديد كل غير المُصدّرة", "Select all pending")} ({pending.length})
        </button>
        {!!selected.length && (
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setSelected([])}>
            {t("إلغاء التحديد", "Clear selection")}
          </button>
        )}
      </div>

      {error && <p role="alert" className="sap-error">{error}</p>}
      {notice && <p role="status" className="sap-notice">{notice}</p>}

      <div className="records-wrap">
        <table className="records-table">
          <thead><tr>{headers.map((label) => <th key={label}>{label}</th>)}</tr></thead>
          <tbody>
            {transactions.map((tx) => {
              const state = exportsById.get(tx._id);
              const done = state?.status === "synced";
              return (
                <tr key={tx._id}>
                  <td>
                    <input type="checkbox"
                      aria-label={t(`تحديد ${tx.reference}`, `Select ${tx.reference}`)}
                      checked={selected.includes(tx._id)}
                      disabled={busy || done || tx.status !== "posted"}
                      onChange={() => toggle(tx._id)} />
                  </td>
                  <td>{tx.reference}</td>
                  <td>{new Date(tx.date).toLocaleDateString(locale)}</td>
                  <td>{kindLabel(tx.kind)}</td>
                  <td>{tx.category} | {tx.description}</td>
                  <td>{tx.currency} {Number(tx.amount).toLocaleString(locale, { minimumFractionDigits: 2 })}</td>
                  <td>
                    {done
                      ? `${t("تم التصدير", "Exported")}${state.sapEntryNumber ? ` (#${state.sapEntryNumber})` : ""}`
                      : state?.status === "failed"
                        ? <span title={state.error || ""}>{t("فشل التصدير (يمكن إعادة المحاولة)", "Failed (can retry)")}{state.error ? ` — ${state.error}` : ""}</span>
                        : tx.status !== "posted"
                          ? t("غير مُرحّلة", "Not posted")
                          : t("لم تُصدَّر بعد", "Not exported")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!transactions.length && <p>{t("لا توجد معاملات مالية بعد.", "No finance transactions yet.")}</p>}
      {!!transactions.length && !pending.length && (
        <p>{t("لا توجد معاملات مُرحّلة غير مُصدّرة.", "There are no unexported posted transactions.")}</p>
      )}
    </section>
  );
}
