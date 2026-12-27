import { Router } from "express";
import { authenticate, restrictTo } from "../../middleware/auth.middleware.js";
import * as facility from "./schoolFacility.controller.js";

const router = Router();
// All staff may view the inventory; leadership and teachers/supervisors manage it.
const viewers = restrictTo(
  "admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor",
  "transport_manager", "bus_supervisor", "driver", "accountant", "accounting_manager",
  "receptionist", "security", "nurse", "cleaner"
);
const managers = restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor");

router.get("/", authenticate, viewers, facility.listFacilityItems);
router.post("/seed-examples", authenticate, managers, facility.seedFacilityExamples);
router.post("/", authenticate, managers, facility.createFacilityItem);
router.patch("/:id", authenticate, managers, facility.updateFacilityItem);
router.delete("/:id", authenticate, managers, facility.deleteFacilityItem);

export default router;
