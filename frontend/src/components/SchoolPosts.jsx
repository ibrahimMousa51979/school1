import { useCallback, useEffect, useState } from "react";
import { Heart, MessageCircle, Newspaper, Pencil, Send, Trash2 } from "lucide-react";
import api from "../api/axiosClient.js";

// School posts: the school publishes content (text, image, video) from
// inside the site; parents and staff comment on published posts.
// All user text is rendered as plain text (no HTML), so comments and
// posts cannot inject scripts.

const LEADER_ROLES = ["admin", "school_admin", "vice_principal"];

const CATEGORIES = {
  ar: { general: "عام", news: "أخبار", event: "فعالية", activity: "نشاط", achievement: "إنجاز" },
  en: { general: "General", news: "News", event: "Event", activity: "Activity", achievement: "Achievement" },
};

// Turn a YouTube/Vimeo page link into a safe embed URL; anything else that
// looks like a video file is played directly. Returns null for other links.
export function videoEmbed(url) {
  try {
    const u = new URL(String(url || ""));
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id = "";
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v") || (u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : "") || (u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : "");
    } else if (host === "youtu.be") {
      id = u.pathname.split("/")[1] || "";
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vid = u.pathname.split("/").filter(Boolean).pop() || "";
      if (/^\d+$/.test(vid)) return { type: "iframe", src: `https://player.vimeo.com/video/${vid}` };
    }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u.pathname)) return { type: "file", src: u.href };
    return null;
  } catch {
    return null;
  }
}

function PostVideo({ url, title }) {
  const embed = videoEmbed(url);
  if (!embed) return null;
  if (embed.type === "file") {
    return <video src={embed.src} controls preload="metadata" style={{ width: "100%", maxHeight: 420, borderRadius: 12, background: "#000" }} />;
  }
  return (
    <div style={{ position: "relative", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", background: "#000" }}>
      <iframe
        src={embed.src}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}

const emptyForm = { title: "", body: "", category: "general", imageUrl: "", videoUrl: "", status: "published", commentsEnabled: true };

export default function SchoolPosts({ currentUser }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const t = (ar, en) => (lang === "ar" ? ar : en);
  const me = currentUser?._id || currentUser?.id || "";
  const role = currentUser?.role || "";
  const canPost = Boolean(me); // employees and parents may publish
  const isLeader = LEADER_ROLES.includes(role);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [openComments, setOpenComments] = useState({});
  const [comments, setComments] = useState({});
  const [drafts, setDrafts] = useState({});
  const [replyTo, setReplyTo] = useState({});

  const load = useCallback(async () => {
    try {
      const r = await api.get("/school/posts?limit=100");
      setPosts(r.data.posts || []);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر تحميل منشورات المدرسة.", "Unable to load school posts."));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => { load(); }, [load]);

  const submitPost = async (e) => {
    e.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      if (editingId) {
        const r = await api.patch(`/school/posts/${editingId}`, form);
        setPosts((prev) => prev.map((p) => (p._id === editingId ? r.data.post : p)));
        setNotice(t("تم حفظ المنشور.", "Post saved."));
      } else {
        const r = await api.post("/school/posts", form);
        setPosts((prev) => [r.data.post, ...prev]);
        setNotice(form.status === "draft" ? t("تم حفظ المسودة.", "Draft saved.") : t("تم نشر المنشور.", "Post published."));
      }
      setForm(emptyForm); setEditingId("");
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حفظ المنشور.", "Unable to save the post."));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (post) => {
    setEditingId(post._id);
    setForm({
      title: post.title || "", body: post.body || "", category: post.category || "general",
      imageUrl: post.imageUrl || "", videoUrl: post.videoUrl || "",
      status: post.status || "published", commentsEnabled: post.commentsEnabled !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removePost = async (post) => {
    if (!window.confirm(t("حذف هذا المنشور وكل تعليقاته؟", "Delete this post and all its comments?"))) return;
    try {
      await api.delete(`/school/posts/${post._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== post._id));
      setNotice(t("تم حذف المنشور.", "Post deleted."));
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حذف المنشور.", "Unable to delete the post."));
    }
  };

  const toggleLike = async (post) => {
    try {
      const r = await api.post(`/school/posts/${post._id}/like`);
      setPosts((prev) => prev.map((p) => (p._id === post._id ? { ...p, likesCount: r.data.likesCount, likedByMe: r.data.likedByMe } : p)));
    } catch { /* keep current state */ }
  };

  const toggleComments = async (post) => {
    const open = !openComments[post._id];
    setOpenComments((prev) => ({ ...prev, [post._id]: open }));
    if (open && !comments[post._id]) {
      try {
        const r = await api.get(`/school/posts/${post._id}/comments`);
        setComments((prev) => ({ ...prev, [post._id]: r.data.comments || [] }));
      } catch (err) {
        setError(err.response?.data?.message || t("تعذّر تحميل التعليقات.", "Unable to load comments."));
      }
    }
  };

  const submitComment = async (e, post) => {
    e.preventDefault();
    const body = String(drafts[post._id] || "").trim();
    if (!body) return;
    try {
      const r = await api.post(`/school/posts/${post._id}/comments`, {
        body,
        parentComment: replyTo[post._id] || undefined,
      });
      setComments((prev) => ({ ...prev, [post._id]: [...(prev[post._id] || []), r.data.comment] }));
      setPosts((prev) => prev.map((p) => (p._id === post._id ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p)));
      setDrafts((prev) => ({ ...prev, [post._id]: "" }));
      setReplyTo((prev) => ({ ...prev, [post._id]: "" }));
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر إضافة التعليق.", "Unable to add the comment."));
    }
  };

  const removeComment = async (post, comment) => {
    if (!window.confirm(t("حذف هذا التعليق؟", "Delete this comment?"))) return;
    try {
      await api.delete(`/school/posts/${post._id}/comments/${comment._id}`);
      setComments((prev) => ({
        ...prev,
        [post._id]: (prev[post._id] || []).filter((c) => c._id !== comment._id && c.parentComment !== comment._id),
      }));
      setPosts((prev) => prev.map((p) => (p._id === post._id ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 1) - 1) } : p)));
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حذف التعليق.", "Unable to delete the comment."));
    }
  };

  const fmtDate = (value) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(lang === "ar" ? "ar-AE" : "en-US");
  };

  if (loading) return <p className="state-msg loading-msg">{t("جارٍ تحميل منشورات المدرسة...", "Loading school posts...")}</p>;

  const inputStyle = { padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 8, width: "100%" };

  return (
    <section style={{ display: "grid", gap: 16, padding: 20, maxWidth: 860, margin: "0 auto" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <Newspaper size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{t("منشورات المدرسة", "School Posts")}</h2>
      </header>
      {notice && <p style={{ color: "#15803d", fontSize: "0.9rem" }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      {canPost && (
        <form onSubmit={submitPost} style={{ display: "grid", gap: 10, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 16 }}>
          <strong>{editingId ? t("تعديل المنشور", "Edit post") : t("منشور جديد", "New post")}</strong>
          <input style={inputStyle} value={form.title} maxLength={200} required
            placeholder={t("عنوان المنشور", "Post title")}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea style={{ ...inputStyle, minHeight: 110 }} value={form.body} maxLength={10000} required
            placeholder={t("اكتب محتوى المنشور هنا...", "Write the post content here...")}
            onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
            <label style={{ display: "grid", gap: 4, fontSize: "0.85rem" }}>{t("التصنيف", "Category")}
              <select style={inputStyle} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {Object.entries(CATEGORIES[lang]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: "0.85rem" }}>{t("الحالة", "Status")}
              <select style={inputStyle} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">{t("منشور", "Published")}</option>
                <option value="draft">{t("مسودة", "Draft")}</option>
              </select>
            </label>
          </div>
          <input style={inputStyle} value={form.imageUrl} dir="ltr" inputMode="url"
            placeholder={t("رابط صورة (اختياري) https://...", "Image link (optional) https://...")}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          <input style={inputStyle} value={form.videoUrl} dir="ltr" inputMode="url"
            placeholder={t("رابط فيديو يوتيوب أو فيميو أو mp4 (اختياري)", "YouTube / Vimeo / mp4 video link (optional)")}
            onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: "0.9rem" }}>
            <input type="checkbox" checked={form.commentsEnabled}
              onChange={(e) => setForm({ ...form, commentsEnabled: e.target.checked })} />
            {t("السماح بالتعليقات", "Allow comments")}
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" disabled={saving} className="btn" style={{ marginTop: 0 }}>
              {saving ? t("جارٍ الحفظ...", "Saving...") : editingId ? t("حفظ التعديل", "Save changes") : form.status === "draft" ? t("حفظ مسودة", "Save draft") : t("نشر", "Publish")}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }}
                onClick={() => { setEditingId(""); setForm(emptyForm); }}>
                {t("إلغاء", "Cancel")}
              </button>
            )}
          </div>
        </form>
      )}

      {posts.length === 0 && (
        <p className="state-msg empty-msg">{t("لا توجد منشورات بعد.", "No posts yet.")}</p>
      )}

      {posts.map((post) => {
        const mine = String(post.author?._id || post.author) === String(me);
        const postComments = comments[post._id] || [];
        const topLevel = postComments.filter((c) => !c.parentComment);
        const repliesOf = (id) => postComments.filter((c) => String(c.parentComment) === String(id));
        const renderComment = (comment, isReply) => (
          <div key={comment._id} style={{ marginInlineStart: isReply ? 28 : 0, background: "#f8fafc", borderRadius: 10, padding: "8px 12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: "0.9rem" }}>{comment.author?.name || t("مستخدم", "User")}</strong>
              <small style={{ color: "#64748b" }}>{fmtDate(comment.createdAt)}</small>
            </div>
            <p style={{ margin: "4px 0", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{comment.body}</p>
            <div style={{ display: "flex", gap: 12 }}>
              {!isReply && post.commentsEnabled && (
                <button type="button" style={{ background: "none", border: 0, color: "#176b49", cursor: "pointer", padding: 0, fontSize: "0.85rem" }}
                  onClick={() => setReplyTo((prev) => ({ ...prev, [post._id]: comment._id }))}>
                  {t("رد", "Reply")}
                </button>
              )}
              {(isLeader || String(comment.author?._id || comment.author) === String(me)) && (
                <button type="button" style={{ background: "none", border: 0, color: "#b91c1c", cursor: "pointer", padding: 0, fontSize: "0.85rem", display: "inline-flex", gap: 4, alignItems: "center" }}
                  onClick={() => removeComment(post, comment)}>
                  <Trash2 size={14} /> {t("حذف", "Delete")}
                </button>
              )}
            </div>
            {!isReply && repliesOf(comment._id).map((reply) => renderComment(reply, true))}
          </div>
        );
        return (
          <article key={post._id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 16, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ background: "#e7f4ec", color: "#176b49", borderRadius: 999, padding: "2px 12px", fontSize: "0.8rem", fontWeight: 700 }}>
                {CATEGORIES[lang][post.category] || post.category}
              </span>
              {post.status === "draft" && (
                <span style={{ background: "#fef3c7", color: "#92400e", borderRadius: 999, padding: "2px 12px", fontSize: "0.8rem", fontWeight: 700 }}>
                  {t("مسودة", "Draft")}
                </span>
              )}
              <small style={{ color: "#64748b" }}>
                {post.author?.name || ""} · {fmtDate(post.publishedAt || post.createdAt)}
              </small>
            </div>
            <h3 style={{ margin: 0, overflowWrap: "anywhere" }}>{post.title}</h3>
            <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.9, overflowWrap: "anywhere" }}>{post.body}</p>
            {post.imageUrl && (
              <img src={post.imageUrl} alt={post.title} loading="lazy"
                style={{ width: "100%", maxHeight: 460, objectFit: "cover", borderRadius: 12 }}
                onError={(e) => { e.currentTarget.style.display = "none"; }} />
            )}
            {post.videoUrl && <PostVideo url={post.videoUrl} title={post.title} />}
            <div style={{ display: "flex", gap: 16, alignItems: "center", borderTop: "1px solid #f1f5f9", paddingTop: 10, flexWrap: "wrap" }}>
              <button type="button" onClick={() => toggleLike(post)}
                style={{ background: "none", border: 0, cursor: "pointer", display: "inline-flex", gap: 6, alignItems: "center", color: post.likedByMe ? "#dc2626" : "#475569", fontWeight: 700 }}>
                <Heart size={18} fill={post.likedByMe ? "#dc2626" : "none"} /> {post.likesCount || 0}
              </button>
              <button type="button" onClick={() => toggleComments(post)}
                style={{ background: "none", border: 0, cursor: "pointer", display: "inline-flex", gap: 6, alignItems: "center", color: "#475569", fontWeight: 700 }}>
                <MessageCircle size={18} /> {t("التعليقات", "Comments")} ({post.commentsCount || 0})
              </button>
              {(isLeader || mine) && (
                <>
                  <button type="button" onClick={() => startEdit(post)}
                    style={{ background: "none", border: 0, cursor: "pointer", display: "inline-flex", gap: 4, alignItems: "center", color: "#176b49" }}>
                    <Pencil size={15} /> {t("تعديل", "Edit")}
                  </button>
                  <button type="button" onClick={() => removePost(post)}
                    style={{ background: "none", border: 0, cursor: "pointer", display: "inline-flex", gap: 4, alignItems: "center", color: "#b91c1c" }}>
                    <Trash2 size={15} /> {t("حذف", "Delete")}
                  </button>
                </>
              )}
            </div>
            {openComments[post._id] && (
              <div style={{ display: "grid", gap: 8 }}>
                {topLevel.length === 0 && <p style={{ color: "#64748b", margin: 0 }}>{t("لا توجد تعليقات بعد. كن أول من يعلق.", "No comments yet. Be the first to comment.")}</p>}
                {topLevel.map((comment) => renderComment(comment, false))}
                {post.status === "published" && post.commentsEnabled ? (
                  <form onSubmit={(e) => submitComment(e, post)} style={{ display: "flex", gap: 8 }}>
                    <input style={{ ...inputStyle, flex: 1 }} value={drafts[post._id] || ""} maxLength={1000}
                      placeholder={replyTo[post._id] ? t("اكتب ردك...", "Write your reply...") : t("اكتب تعليقك...", "Write your comment...")}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))} />
                    {replyTo[post._id] && (
                      <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }}
                        onClick={() => setReplyTo((prev) => ({ ...prev, [post._id]: "" }))}>
                        {t("إلغاء الرد", "Cancel reply")}
                      </button>
                    )}
                    <button type="submit" className="btn" style={{ marginTop: 0, display: "inline-flex", gap: 6, alignItems: "center" }}>
                      <Send size={15} /> {t("تعليق", "Comment")}
                    </button>
                  </form>
                ) : (
                  <p style={{ color: "#64748b", margin: 0 }}>{t("التعليقات مغلقة على هذا المنشور.", "Comments are closed on this post.")}</p>
                )}
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
