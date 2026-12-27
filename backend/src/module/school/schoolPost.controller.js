import mongoose from "mongoose";
import { schoolPostModel, schoolPostCommentModel } from "../../../models/school/schoolPost.model.js";
import { notifySchool } from "../../../models/school/schoolNotification.model.js";
import { isSafeHttpUrl } from "../../utils/safeUrl.js";

// Any signed-in employee or parent may publish, view and comment.
// A non-admin may edit/delete only their own post or comment;
// school leadership moderates (may delete any post/comment).
const LEADER_ROLES = ["admin", "school_admin", "vice_principal"];
const CATEGORIES = ["general", "news", "event", "activity", "achievement"];

function fail(res, status, message) {
  return res.status(status).json({ message });
}
const isLeader = (req) => LEADER_ROLES.includes(req.user.role);
const isAuthor = (req, doc) => String(doc.author?._id || doc.author) === String(req.user._id);

function cleanPostInput(body = {}) {
  const out = {};
  if (body.title !== undefined) out.title = String(body.title).trim().slice(0, 200);
  if (body.body !== undefined) out.body = String(body.body).trim().slice(0, 10000);
  if (body.category !== undefined) out.category = CATEGORIES.includes(body.category) ? body.category : "general";
  if (body.imageUrl !== undefined) out.imageUrl = String(body.imageUrl || "").trim();
  if (body.videoUrl !== undefined) out.videoUrl = String(body.videoUrl || "").trim();
  if (body.status !== undefined) out.status = body.status === "draft" ? "draft" : "published";
  if (body.commentsEnabled !== undefined) out.commentsEnabled = body.commentsEnabled !== false;
  return out;
}

function validateUrls(res, data) {
  if (data.imageUrl && !isSafeHttpUrl(data.imageUrl)) {
    fail(res, 400, "Image link must be a valid http(s) URL.");
    return false;
  }
  if (data.videoUrl && !isSafeHttpUrl(data.videoUrl)) {
    fail(res, 400, "Video link must be a valid http(s) URL (YouTube, Vimeo, or a direct .mp4/.webm link).");
    return false;
  }
  return true;
}

async function withCounts(posts, req) {
  const ids = posts.map((p) => p._id);
  const counts = ids.length
    ? await schoolPostCommentModel.aggregate([
        { $match: { post: { $in: ids } } },
        { $group: { _id: "$post", count: { $sum: 1 } } },
      ])
    : [];
  const byId = new Map(counts.map((c) => [String(c._id), c.count]));
  return posts.map((p) => {
    const o = p.toObject ? p.toObject() : { ...p };
    o.commentsCount = byId.get(String(o._id)) || 0;
    o.likesCount = (o.likes || []).length;
    o.likedByMe = (o.likes || []).some((id) => String(id) === String(req.user._id));
    delete o.likes;
    return o;
  });
}

export const listPosts = async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    // Published posts for everyone signed in; drafts only for their author
    // and school leadership.
    const filter = isLeader(req)
      ? {}
      : { $or: [{ status: "published" }, { author: req.user._id }] };
    if (CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
    const posts = await schoolPostModel
      .find(filter)
      .populate("author", "name role")
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(limit);
    return res.json({ posts: await withCounts(posts, req) });
  } catch {
    return fail(res, 500, "Unable to load school posts.");
  }
};

export const createPost = async (req, res) => {
  try {
    const data = cleanPostInput(req.body);
    if (!data.title || !data.body) return fail(res, 400, "Title and content are required.");
    if (!validateUrls(res, data)) return undefined;
    const post = await schoolPostModel.create({
      ...data,
      author: req.user._id,
      publishedAt: data.status === "draft" ? null : new Date(),
    });
    if (post.status === "published") {
      await notifySchool({
        type: "general",
        titleAr: "منشور جديد من المدرسة",
        titleEn: "New school post",
        bodyAr: post.title,
        bodyEn: post.title,
        audience: ["all"],
        createdBy: req.user._id,
      });
    }
    const populated = await post.populate("author", "name role");
    return res.status(201).json({ post: (await withCounts([populated], req))[0] });
  } catch {
    return fail(res, 500, "Unable to create the post.");
  }
};

async function loadPost(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    fail(res, 404, "Post not found.");
    return null;
  }
  const post = await schoolPostModel.findById(req.params.id);
  if (!post) {
    fail(res, 404, "Post not found.");
    return null;
  }
  return post;
}

const canSee = (req, post) =>
  post.status === "published" || isLeader(req) || isAuthor(req, post);

export const updatePost = async (req, res) => {
  try {
    const post = await loadPost(req, res);
    if (!post) return undefined;
    if (!isLeader(req) && !isAuthor(req, post)) return fail(res, 403, "You can only edit your own posts.");
    const data = cleanPostInput(req.body);
    if ((data.title !== undefined && !data.title) || (data.body !== undefined && !data.body)) {
      return fail(res, 400, "Title and content are required.");
    }
    if (!validateUrls(res, data)) return undefined;
    const wasDraft = post.status === "draft";
    Object.assign(post, data);
    if (post.status === "published" && !post.publishedAt) post.publishedAt = new Date();
    if (post.status === "draft") post.publishedAt = null;
    await post.save();
    if (wasDraft && post.status === "published") {
      await notifySchool({
        type: "general",
        titleAr: "منشور جديد من المدرسة",
        titleEn: "New school post",
        bodyAr: post.title,
        bodyEn: post.title,
        audience: ["all"],
        createdBy: req.user._id,
      });
    }
    const populated = await post.populate("author", "name role");
    return res.json({ post: (await withCounts([populated], req))[0] });
  } catch {
    return fail(res, 500, "Unable to update the post.");
  }
};

export const deletePost = async (req, res) => {
  try {
    const post = await loadPost(req, res);
    if (!post) return undefined;
    if (!isLeader(req) && !isAuthor(req, post)) return fail(res, 403, "You can only delete your own posts.");
    await schoolPostCommentModel.deleteMany({ post: post._id });
    await post.deleteOne();
    return res.json({ ok: true });
  } catch {
    return fail(res, 500, "Unable to delete the post.");
  }
};

export const togglePostLike = async (req, res) => {
  try {
    const post = await loadPost(req, res);
    if (!post) return undefined;
    if (!canSee(req, post)) return fail(res, 404, "Post not found.");
    const mine = post.likes.some((id) => String(id) === String(req.user._id));
    if (mine) post.likes = post.likes.filter((id) => String(id) !== String(req.user._id));
    else post.likes.push(req.user._id);
    await post.save();
    return res.json({ likesCount: post.likes.length, likedByMe: !mine });
  } catch {
    return fail(res, 500, "Unable to update the like.");
  }
};

export const listComments = async (req, res) => {
  try {
    const post = await loadPost(req, res);
    if (!post) return undefined;
    if (!canSee(req, post)) return fail(res, 404, "Post not found.");
    const comments = await schoolPostCommentModel
      .find({ post: post._id })
      .populate("author", "name role")
      .sort({ createdAt: 1 })
      .limit(500);
    return res.json({ comments });
  } catch {
    return fail(res, 500, "Unable to load comments.");
  }
};

export const createComment = async (req, res) => {
  try {
    const post = await loadPost(req, res);
    if (!post) return undefined;
    if (!canSee(req, post) || post.status !== "published") return fail(res, 404, "Post not found.");
    if (!post.commentsEnabled) return fail(res, 403, "Comments are closed on this post.");
    const body = String(req.body?.body || "").trim().slice(0, 1000);
    if (!body) return fail(res, 400, "Comment text is required.");
    // Anti-spam: at most 10 comments per user per minute.
    const recent = await schoolPostCommentModel.countDocuments({
      author: req.user._id,
      createdAt: { $gte: new Date(Date.now() - 60_000) },
    });
    if (recent >= 10) return fail(res, 429, "Too many comments. Please wait a minute and try again.");
    let parentComment = null;
    if (req.body?.parentComment && mongoose.isValidObjectId(req.body.parentComment)) {
      const parent = await schoolPostCommentModel.findOne({ _id: req.body.parentComment, post: post._id });
      if (parent) parentComment = parent.parentComment || parent._id;
    }
    const comment = await schoolPostCommentModel.create({
      post: post._id,
      author: req.user._id,
      body,
      parentComment,
    });
    const populated = await comment.populate("author", "name role");
    return res.status(201).json({ comment: populated });
  } catch {
    return fail(res, 500, "Unable to add the comment.");
  }
};

export const deleteComment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.commentId)) return fail(res, 404, "Comment not found.");
    const comment = await schoolPostCommentModel.findOne({
      _id: req.params.commentId,
      post: req.params.id,
    });
    if (!comment) return fail(res, 404, "Comment not found.");
    // Own comment, or school leadership moderating.
    if (!isLeader(req) && !isAuthor(req, comment)) {
      return fail(res, 403, "You can only delete your own comments.");
    }
    // Deleting a top-level comment also removes its replies.
    await schoolPostCommentModel.deleteMany({
      $or: [{ _id: comment._id }, { parentComment: comment._id }],
    });
    return res.json({ ok: true });
  } catch {
    return fail(res, 500, "Unable to delete the comment.");
  }
};
