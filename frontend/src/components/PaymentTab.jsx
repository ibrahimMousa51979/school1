import { useEffect, useState } from "react";
import api from "../api/axiosClient";

// Parent payments: list own payments and record a pending payment against
// an invoice. No card gateway is connected yet, so finance staff confirm
// the payment after checking the bank transfer / receipt.
export default function PaymentTab() {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const methodLabel = (value) => ({
    bank_transfer: lang === "ar" ? "تحويل بنكي" : "Bank transfer",
    cash: lang === "ar" ? "نقدًا" : "Cash",
    card: lang === "ar" ? "بطاقة" : "Card",
    cheque: lang === "ar" ? "شيك" : "Cheque",
    check: lang === "ar" ? "شيك" : "Check",
    online: lang === "ar" ? "عبر الإنترنت" : "Online",
  }[value] || value);
  const statusLabel = (value) => ({
    pending: lang === "ar" ? "قيد الانتظار" : "Pending",
    completed: lang === "ar" ? "مكتملة" : "Completed",
    confirmed: lang === "ar" ? "مؤكدة" : "Confirmed",
    approved: lang === "ar" ? "معتمدة" : "Approved",
    paid: lang === "ar" ? "مدفوعة" : "Paid",
    rejected: lang === "ar" ? "مرفوضة" : "Rejected",
    failed: lang === "ar" ? "فشلت" : "Failed",
    cancelled: lang === "ar" ? "ملغاة" : "Cancelled",
  }[value] || value);
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [invoiceId, setInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    Promise.all([
      api.get("/school/payments/my-payments"),
      api.get("/school/parent/invoices"),
    ])
      .then(([mine, inv]) => {
        setPayments(mine.data.payments || []);
        const open = (inv.data.invoices || []).filter(
          (i) => i.status !== "paid" && i.status !== "cancelled",
        );
        setInvoices(open);
        if (open.length && !invoiceId) setInvoiceId(open[0]._id);
      })
      .catch((err) => setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل الدفعات." : "Unable to load payments.")));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.post("/school/payments/create-intent", {
        invoiceId,
        amount: Number(amount),
        paymentMethod: "bank_transfer",
      });
      setNotice(lang === "ar" ? "سُجّلت الدفعة وهي قيد الانتظار، وستؤكدها إدارة الحسابات بعد مراجعة التحويل." : "Your payment has been recorded as pending. Finance will confirm it after reviewing the transfer.");
      setAmount("");
      load();
    } catch (err) {
      setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تسجيل الدفعة." : "Unable to record the payment."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h3>{lang === "ar" ? "الدفع" : "Payments"}</h3>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {invoices.length ? (
        <form onSubmit={submit}>
          <label>
            {lang === "ar" ? "الفاتورة" : "Invoice"}
            <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} required aria-label={lang === "ar" ? "الفاتورة" : "Invoice"}>
              {invoices.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.invoiceNumber} — {i.description} — {lang === "ar" ? "المتبقي" : "Remaining"} {i.amount - i.paidAmount} {i.currency}
                </option>
              ))}
            </select>
          </label>
          <label>
            {lang === "ar" ? "المبلغ" : "Amount"}
            <input type="number" min="0.01" step="0.01" required value={amount}
              placeholder={lang === "ar" ? "أدخل المبلغ" : "Enter the amount"}
              onChange={(e) => setAmount(e.target.value)} />
          </label>
          <button type="submit" disabled={busy}>{busy ? (lang === "ar" ? "جارٍ التسجيل…" : "Recording…") : (lang === "ar" ? "تسجيل دفعة" : "Record payment")}</button>
        </form>
      ) : (
        <p>{lang === "ar" ? "لا توجد فواتير مستحقة." : "No outstanding invoices."}</p>
      )}
      <h4>{lang === "ar" ? "دفعاتي" : "My payments"}</h4>
      {payments.length ? (
        <ul>
          {payments.map((p) => (
            <li key={p._id}>
              {p.invoice?.invoiceNumber || ""} · {p.amount} {p.currency} · {methodLabel(p.method)} · {statusLabel(p.status)}
            </li>
          ))}
        </ul>
      ) : (
        <p>{lang === "ar" ? "لا توجد دفعات بعد." : "No payments yet."}</p>
      )}
    </section>
  );
}
