import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as site from "./site.controller.js";

const router = Router();
router.post("/contact", site.submitContactInquiry);
router.get("/contact", authenticate, restrictTo("admin", "school_admin"), site.listContactInquiries);
router.patch("/contact/:id", authenticate, restrictTo("admin", "school_admin"), site.updateContactInquiry);
export default router;
