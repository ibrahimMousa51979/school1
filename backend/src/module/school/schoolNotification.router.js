import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import * as notification from "./schoolNotification.controller.js";

const router = Router();

router.get("/", authenticate, notification.listNotifications);
router.post("/read-all", authenticate, notification.markAllNotificationsRead);
router.patch("/:id/read", authenticate, notification.markNotificationRead);

export default router;
