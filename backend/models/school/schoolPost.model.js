import mongoose from "mongoose";

// School posts: content the school publishes from inside the site
// (news, events, activities, achievements) with optional image and video.
// Parents and staff can comment on published posts.
const schoolPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 10000 },
    category: {
      type: String,
      enum: ["general", "news", "event", "activity", "achievement"],
      default: "general",
    },
    imageUrl: { type: String, trim: true, default: "", maxlength: 2048 },
    // YouTube / Vimeo link (embedded) or a direct video file link (.mp4/.webm).
    videoUrl: { type: String, trim: true, default: "", maxlength: 2048 },
    status: { type: String, enum: ["draft", "published"], default: "published", index: true },
    commentsEnabled: { type: Boolean, default: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

schoolPostSchema.index({ status: 1, publishedAt: -1, createdAt: -1 });

export const schoolPostModel =
  mongoose.models.SchoolPost || mongoose.model("SchoolPost", schoolPostSchema);

const schoolPostCommentSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolPost", required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    // One reply level: a reply points at its top-level comment.
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolPostComment", default: null },
  },
  { timestamps: true }
);

schoolPostCommentSchema.index({ post: 1, createdAt: 1 });
schoolPostCommentSchema.index({ author: 1, createdAt: -1 });

export const schoolPostCommentModel =
  mongoose.models.SchoolPostComment ||
  mongoose.model("SchoolPostComment", schoolPostCommentSchema);
