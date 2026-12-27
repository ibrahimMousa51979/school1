import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as payment from "./schoolPayment.controller.js";

const router = Router();
const signedIn = authenticate;

router.post("/create-intent", signedIn, payment.createPaymentIntent);
router.post("/confirm", signedIn, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager"), payment.confirmPayment);
router.post("/manual", signedIn, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager", "receptionist"), payment.recordManualPayment);
router.post("/:id/upload-proof", signedIn, payment.uploadPaymentProof);
router.patch("/:id/verify", signedIn, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager"), payment.verifyPayment);
router.get("/my-payments", signedIn, payment.getMyPayments);
router.get("/", signedIn, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager"), payment.listPayments);

export default router;