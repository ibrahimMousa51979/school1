import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as announcement from "./schoolAnnouncement.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/", signedIn, announcement.listAnnouncements);
router.post("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher"), announcement.createAnnouncement);
router.patch("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher"), announcement.updateAnnouncement);
router.delete("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal"), announcement.deleteAnnouncement);
router.post("/:id/read", signedIn, announcement.markAnnouncementRead);

export default router;