import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as audit from "./schoolAuditLog.controller.js";

const router = Router();
const signedIn = authenticate;

router.get("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager"), audit.listAuditLogs);

export default router;