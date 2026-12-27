import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as calendar from "./schoolCalendarEvent.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/", signedIn, calendar.listCalendarEvents);
router.post("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher"), calendar.createCalendarEvent);
router.patch("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher"), calendar.updateCalendarEvent);
router.delete("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal"), calendar.deleteCalendarEvent);

export default router;