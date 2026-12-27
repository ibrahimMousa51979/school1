import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../../middleware/auth.middleware.js";
import * as posts from "./schoolPost.controller.js";

const router = Router();

// Extra brake on comment spam (the controller also limits per user).
const commentLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many comments. Please wait a minute and try again." },
});

router.get("/", authenticate, posts.listPosts);
// Employees and parents may publish, view and comment. Editing/deleting a
// post is own-post only (school leadership moderates), enforced in controller.
router.post("/", authenticate, posts.createPost);
router.patch("/:id", authenticate, posts.updatePost);
router.delete("/:id", authenticate, posts.deletePost);
router.post("/:id/like", authenticate, posts.togglePostLike);
router.get("/:id/comments", authenticate, posts.listComments);
router.post("/:id/comments", authenticate, commentLimiter, posts.createComment);
router.delete("/:id/comments/:commentId", authenticate, posts.deleteComment);

export default router;
