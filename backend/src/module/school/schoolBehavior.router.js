import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as behavior from "./schoolBehavior.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/", signedIn, behavior.listBehaviors);
router.post("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor"), behavior.createBehavior);
router.patch("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor"), behavior.updateBehavior);
router.delete("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal"), behavior.deleteBehavior);
router.get("/summary", signedIn, behavior.getBehaviorSummary);

export default router;