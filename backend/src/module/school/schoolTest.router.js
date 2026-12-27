import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as test from "./schoolTest.controller.js";

const router = Router();
const creators = restrictTo("admin", "school_admin", "vice_principal", "teacher");

router.get("/", authenticate, test.listTests);
router.get("/options", authenticate, creators, test.testOptions);
router.post("/", authenticate, creators, test.createTest);
router.patch("/:id", authenticate, creators, test.updateTest);
router.delete("/:id", authenticate, creators, test.deleteTest);

export default router;
