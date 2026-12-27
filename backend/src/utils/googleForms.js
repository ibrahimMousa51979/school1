// Validate a Google Forms link and build the embeddable version of it.
// Accepted: https://forms.gle/<code>
//           https://docs.google.com/forms/d/e/<id>/viewform
//           https://docs.google.com/forms/d/<id>/viewform
//           (optional /u/<n>/ segment, optional query string)
// Rejected: edit links, other hosts, non-https links.
export function parseGoogleFormUrl(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;

  if (url.hostname === "forms.gle") {
    if (!/^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null;
    // Short links redirect to the form; they cannot be rewritten locally,
    // so the same link is used for embedding and for opening in a new tab.
    const link = `https://forms.gle${url.pathname.replace(/\/$/, "")}`;
    return { formUrl: link, embedUrl: link };
  }

  if (url.hostname !== "docs.google.com") return null;
  const match = url.pathname.match(/^\/forms\/(?:u\/\d+\/)?d\/(e\/)?([A-Za-z0-9_-]+)\/viewform\/?$/);
  if (!match) return null;
  const base = `https://docs.google.com/forms/d/${match[1] || ""}${match[2]}/viewform`;
  return { formUrl: base, embedUrl: `${base}?embedded=true` };
}
