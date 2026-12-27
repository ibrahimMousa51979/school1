import mongoose from "mongoose";
import { schoolFinanceTransactionModel } from "../../../models/school/schoolFinanceTransaction.model.js";
import { sapExportModel } from "../../../models/school/sapExport.model.js";

// SAP Business One Service Layer integration.
// Honest by design: nothing here claims a live connection until a real
// Login request to the configured SAP server succeeds. Credentials live
// only in the backend .env file and are never returned to the browser.
const REQUIRED = [
  "SAP_SERVICE_LAYER_URL",
  "SAP_COMPANY_DB",
  "SAP_USERNAME",
  "SAP_PASSWORD",
  "SAP_CLEARING_ACCOUNT_CODE",
  "SAP_INCOME_ACCOUNT_CODE",
  "SAP_EXPENSE_ACCOUNT_CODE",
];
const env = (key) => String(process.env[key] || "").trim();

export function sapConfigStatus() {
  const missingSettings = REQUIRED.filter((key) => !env(key));
  const invalidSettings = [];
  let serviceLayerOrigin = "";
  const rawUrl = env("SAP_SERVICE_LAYER_URL");
  if (rawUrl) {
    try {
      const url = new URL(rawUrl);
      if (!["http:", "https:"].includes(url.protocol)) {
        invalidSettings.push({ key: "SAP_SERVICE_LAYER_URL", reason: "must start with http:// or https://" });
      } else if (url.username || url.password) {
        invalidSettings.push({ key: "SAP_SERVICE_LAYER_URL", reason: "must not contain a username or password; use SAP_USERNAME and SAP_PASSWORD" });
      } else {
        serviceLayerOrigin = url.origin;
      }
    } catch {
      invalidSettings.push({ key: "SAP_SERVICE_LAYER_URL", reason: "is not a valid URL, e.g. https://sap-host:50000/b1s/v2" });
    }
  }
  const accountCodes = ["SAP_CLEARING_ACCOUNT_CODE", "SAP_INCOME_ACCOUNT_CODE", "SAP_EXPENSE_ACCOUNT_CODE"]
    .map(env).filter(Boolean);
  if (accountCodes.length === 3 && new Set(accountCodes).size !== 3) {
    invalidSettings.push({ key: "SAP_*_ACCOUNT_CODE", reason: "clearing, income and expense account codes must be three different accounts" });
  }
  return {
    configured: missingSettings.length === 0 && invalidSettings.length === 0,
    missingSettings,
    invalidSettings,
    serviceLayerOrigin,
    // Presence flags only — never the values themselves.
    settingsPresent: Object.fromEntries(REQUIRED.map((key) => [key, Boolean(env(key))])),
  };
}

const baseUrl = () => {
  const url = env("SAP_SERVICE_LAYER_URL").replace(/\/+$/, "");
  if (!url) return "";
  return /\/b1s\/v[12]$/i.test(url) ? url : `${url}/b1s/v2`;
};

function sapErrorMessage(error) {
  if (error?.name === "TimeoutError" || error?.name === "AbortError") {
    return "SAP server did not respond in time. Check SAP_SERVICE_LAYER_URL and that the SAP Service Layer is reachable from the school server.";
  }
  return String(error?.message || "SAP request failed").slice(0, 500);
}

// Extract SAP's own error text without echoing raw response bodies.
async function readSapError(response, fallback) {
  const text = await response.text().catch(() => "");
  try {
    const body = JSON.parse(text);
    const value = body?.error?.message?.value || body?.error?.message || body?.message;
    if (value) return `${fallback} (HTTP ${response.status}): ${String(value).slice(0, 300)}`;
  } catch { /* non-JSON body: do not echo it back */ }
  return `${fallback} (HTTP ${response.status}).`;
}

async function login() {
  const config = sapConfigStatus();
  if (!config.configured) {
    const parts = [];
    if (config.missingSettings.length) parts.push(`missing ${config.missingSettings.join(", ")}`);
    if (config.invalidSettings.length) parts.push(config.invalidSettings.map((i) => `${i.key} ${i.reason}`).join("; "));
    const error = new Error(`SAP is not configured yet (${parts.join("; ")}). Add the SAP_* values to the school backend .env file, then restart the backend.`);
    error.status = 503;
    throw error;
  }
  let response;
  try {
    response = await fetch(`${baseUrl()}/Login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ CompanyDB: env("SAP_COMPANY_DB"), UserName: env("SAP_USERNAME"), Password: env("SAP_PASSWORD") }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    const wrapped = new Error(sapErrorMessage(error));
    wrapped.status = 502;
    throw wrapped;
  }
  if (!response.ok) {
    const error = new Error(await readSapError(response, "SAP login failed"));
    error.status = 502;
    throw error;
  }
  const cookies = response.headers.getSetCookie?.() || [response.headers.get("set-cookie") || ""];
  const cookie = cookies.map((value) => value.split(";")[0]).filter(Boolean).join("; ");
  if (!cookie) {
    const error = new Error("SAP login succeeded but returned no session cookie.");
    error.status = 502;
    throw error;
  }
  return cookie;
}

async function logout(cookie) {
  if (!cookie) return;
  await fetch(`${baseUrl()}/Logout`, { method: "POST", headers: { Cookie: cookie }, signal: AbortSignal.timeout(5000) }).catch(() => {});
}

export const getSapStatus = async (_req, res) => {
  const config = sapConfigStatus();
  let syncedCount = 0;
  let failedCount = 0;
  let exportsList = [];
  let databaseError = "";
  try {
    [syncedCount, failedCount, exportsList] = await Promise.all([
      sapExportModel.countDocuments({ status: "synced" }),
      sapExportModel.countDocuments({ status: "failed" }),
      sapExportModel.find().select("transaction status sapEntryNumber error syncedAt updatedAt").sort({ updatedAt: -1 }).limit(2000).lean(),
    ]);
  } catch {
    databaseError = "Could not read SAP export history from the school database.";
  }
  return res.json({
    provider: "SAP Business One Service Layer",
    configured: config.configured,
    // A status check never logs in, so it never claims "connected".
    connected: false,
    connectionState: config.configured ? "configured_not_tested" : "not_configured",
    serviceLayerOrigin: config.serviceLayerOrigin,
    settingsPresent: config.settingsPresent,
    missingSettings: config.missingSettings,
    invalidSettings: config.invalidSettings,
    syncedCount,
    failedCount,
    databaseError,
    exports: exportsList.map((item) => ({
      transactionId: String(item.transaction),
      status: item.status,
      sapEntryNumber: item.sapEntryNumber,
      error: item.error,
      syncedAt: item.syncedAt,
    })),
  });
};

export const testSapConnection = async (_req, res) => {
  let cookie;
  try {
    cookie = await login();
    return res.json({ connected: true, provider: "SAP Business One Service Layer", message: "SAP login succeeded. The connection works." });
  } catch (error) {
    return res.status(error.status || 502).json({ connected: false, message: sapErrorMessage(error) });
  } finally {
    await logout(cookie);
  }
};

function validateTransaction(tx) {
  if (!["income", "expense"].includes(tx.kind)) return "Transaction kind must be income or expense.";
  const amount = Number(tx.amount);
  if (!Number.isFinite(amount) || amount <= 0) return "Transaction amount must be greater than zero.";
  if (Number.isNaN(new Date(tx.date).getTime())) return "Transaction date is invalid.";
  return "";
}

export const exportTransactionsToSap = async (req, res) => {
  const ids = Array.isArray(req.body?.transactionIds) ? [...new Set(req.body.transactionIds.map(String))] : [];
  if (!ids.length || ids.length > 100 || ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
    return res.status(400).json({ message: "Select between 1 and 100 valid finance transactions." });
  }
  const txs = await schoolFinanceTransactionModel.find({ _id: { $in: ids }, status: "posted" }).lean();
  if (txs.length !== ids.length) {
    return res.status(400).json({ message: "One or more transactions are missing or not posted. Refresh the list and try again." });
  }
  let cookie;
  try {
    cookie = await login();
  } catch (error) {
    return res.status(error.status || 502).json({ message: sapErrorMessage(error) });
  }
  const results = [];
  try {
    for (const tx of txs) {
      let log;
      try {
        const existing = await sapExportModel.findOne({ transaction: tx._id });
        if (existing?.status === "synced") {
          results.push({ transactionId: String(tx._id), reference: tx.reference, status: "synced", sapEntryNumber: existing.sapEntryNumber, message: "Already exported; skipped." });
          continue;
        }
        const problem = validateTransaction(tx);
        if (problem) throw new Error(problem);
        log = await sapExportModel.findOneAndUpdate(
          { transaction: tx._id },
          { $set: { status: "pending", error: "", sapEntryNumber: null } },
          { new: true, upsert: true, setDefaultsOnInsert: true },
        );
        const amount = Number(Number(tx.amount).toFixed(2));
        const clearing = env("SAP_CLEARING_ACCOUNT_CODE");
        const lines = tx.kind === "income"
          ? [
              { AccountCode: clearing, Debit: amount, Credit: 0 },
              { AccountCode: env("SAP_INCOME_ACCOUNT_CODE"), Debit: 0, Credit: amount },
            ]
          : [
              { AccountCode: env("SAP_EXPENSE_ACCOUNT_CODE"), Debit: amount, Credit: 0 },
              { AccountCode: clearing, Debit: 0, Credit: amount },
            ];
        let response;
        try {
          response = await fetch(`${baseUrl()}/JournalEntries`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json", Cookie: cookie },
            body: JSON.stringify({
              ReferenceDate: new Date(tx.date).toISOString().slice(0, 10),
              Memo: `School ${tx.kind}: ${tx.category} - ${tx.description}`.slice(0, 254),
              Reference: String(tx.reference || "").slice(0, 100),
              JournalEntryLines: lines,
            }),
            signal: AbortSignal.timeout(20000),
          });
        } catch (error) {
          throw new Error(sapErrorMessage(error));
        }
        if (!response.ok) throw new Error(await readSapError(response, `SAP rejected ${tx.reference}`));
        const body = await response.json().catch(() => ({}));
        const num = Number(body.JdtNum ?? body.Number ?? body.TransId);
        await sapExportModel.updateOne({ _id: log._id }, { $set: { status: "synced", sapEntryNumber: Number.isFinite(num) ? num : null, syncedAt: new Date(), error: "" } });
        results.push({ transactionId: String(tx._id), reference: tx.reference, status: "synced", sapEntryNumber: Number.isFinite(num) ? num : null });
      } catch (error) {
        if (log?._id) await sapExportModel.updateOne({ _id: log._id }, { $set: { status: "failed", error: sapErrorMessage(error) } }).catch(() => {});
        results.push({ transactionId: String(tx._id), reference: tx.reference, status: "failed", message: sapErrorMessage(error) });
      }
    }
  } finally {
    await logout(cookie);
  }
  const failed = results.filter((item) => item.status === "failed").length;
  return res.status(failed ? 207 : 200).json({ results, synced: results.length - failed, failed });
};
