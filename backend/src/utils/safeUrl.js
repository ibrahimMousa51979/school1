// Only absolute http(s) URLs without embedded credentials may be stored as
// user-supplied links (attachments, documents, payment proofs). This blocks
// javascript:/data: URLs that would execute in a victim's browser on click.
export function isSafeHttpUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password && String(value).length <= 2048;
  } catch { return false; }
}
