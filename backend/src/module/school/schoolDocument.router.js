import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as document from "./schoolDocument.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/", signedIn, document.listDocuments);
router.post("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "teacher", "nurse", "receptionist"), document.createDocument);
router.patch("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal"), document.updateDocument);
router.delete("/:id", signedIn, restrictTo("admin", "school_admin", "vice_principal"), document.deleteDocument);
router.post("/:id/access", signedIn, document.incrementAccess);

export default router;