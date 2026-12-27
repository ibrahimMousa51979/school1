import { schoolIdCounterModel } from "../../models/school/schoolIdCounter.model.js";

const PREFIXES = {
  admin: "ADM", school_admin: "PRN", vice_principal: "VPR", teacher: "TCH",
  supervisor: "SUP", floor_supervisor: "FLR", transport_manager: "TRN",
  bus_supervisor: "BSV", driver: "DRV", accountant: "ACC",
  accounting_manager: "ACM", receptionist: "REC", security: "SEC",
  cleaner: "CLN", nurse: "NUR", parent: "PAR", student: "STU", visitor: "VIS", invoice: "INV", hr: "HR",
  manager: "MGR", employee: "EMP",
};

export async function generateSchoolId(entity, role = entity) {
  const prefix = PREFIXES[role] || "SCH";
  const counter = await schoolIdCounterModel.findByIdAndUpdate(
    `${entity}:${role}`,
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return `${prefix}-${String(counter.sequence).padStart(6, "0")}`;
}

