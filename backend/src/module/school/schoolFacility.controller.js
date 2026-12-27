import mongoose from "mongoose";
import {
  schoolFacilityItemModel,
  facilityCategories,
  facilityConditions,
} from "../../../models/school/schoolFacilityItem.model.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
function handleError(res, error, fallback) {
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

// Starter examples the school can insert with one click, then edit quantities.
const exampleItems = [
  { name: "Football / كرة قدم", category: "sports", quantity: 10, location: "Sports field / الملعب", responsible: "PE teacher / معلم الرياضة" },
  { name: "Basketball / كرة سلة", category: "sports", quantity: 6, location: "Sports field / الملعب", responsible: "PE teacher / معلم الرياضة" },
  { name: "Running track cones & hurdles / أقماع وحواجز جري", category: "sports", quantity: 20, location: "Sports field / الملعب", responsible: "PE teacher / معلم الرياضة" },
  { name: "Stopwatch / ساعة إيقاف", category: "sports", quantity: 4, location: "PE store / مخزن الرياضة", responsible: "PE teacher / معلم الرياضة" },
  { name: "Test tubes & beakers / أنابيب اختبار وكؤوس", category: "lab_chemistry", quantity: 40, location: "Chemistry lab / معمل الكيمياء", responsible: "Chemistry teacher / معلم الكيمياء" },
  { name: "Bunsen burners / مواقد بنزن", category: "lab_chemistry", quantity: 12, location: "Chemistry lab / معمل الكيمياء", responsible: "Chemistry teacher / معلم الكيمياء" },
  { name: "Safety goggles & gloves / نظارات وقفازات أمان", category: "lab_chemistry", quantity: 30, location: "Chemistry lab / معمل الكيمياء", responsible: "Chemistry teacher / معلم الكيمياء" },
  { name: "Microscope / ميكروسكوب", category: "lab_physics", quantity: 8, location: "Physics lab / معمل الفيزياء", responsible: "Physics teacher / معلم الفيزياء" },
  { name: "Electric circuit kits / أطقم دوائر كهربائية", category: "lab_physics", quantity: 15, location: "Physics lab / معمل الفيزياء", responsible: "Physics teacher / معلم الفيزياء" },
  { name: "Pendulum & weights set / بندول وأثقال", category: "lab_physics", quantity: 10, location: "Physics lab / معمل الفيزياء", responsible: "Physics teacher / معلم الفيزياء" },
  { name: "Keyboard / piano / بيانو أو أورغ", category: "music", quantity: 2, location: "Music room / غرفة الموسيقى", responsible: "Music teacher / معلم الموسيقى" },
  { name: "Guitar / جيتار", category: "music", quantity: 5, location: "Music room / غرفة الموسيقى", responsible: "Music teacher / معلم الموسيقى" },
  { name: "Drums & percussion / طبول وآلات إيقاع", category: "music", quantity: 6, location: "Music room / غرفة الموسيقى", responsible: "Music teacher / معلم الموسيقى" },
];

function cleanPayload(body, { partial = false } = {}) {
  const out = {};
  if (!partial || body.name !== undefined) {
    const name = String(body.name || "").trim();
    if (!name) throw badRequest("Item name is required.");
    out.name = name;
  }
  if (!partial || body.category !== undefined) {
    if (!facilityCategories.includes(body.category)) throw badRequest("Choose a valid category.");
    out.category = body.category;
  }
  if (!partial || body.quantity !== undefined) {
    const quantity = Number(body.quantity ?? 1);
    if (!Number.isFinite(quantity) || quantity < 0) throw badRequest("Quantity must be zero or more.");
    out.quantity = Math.round(quantity);
  }
  if (body.condition !== undefined) {
    if (!facilityConditions.includes(body.condition)) throw badRequest("Choose a valid condition.");
    out.condition = body.condition;
  }
  for (const field of ["location", "responsible", "notes"]) {
    if (body[field] !== undefined) out[field] = String(body[field] || "").trim();
  }
  return out;
}

export const listFacilityItems = async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && facilityCategories.includes(req.query.category)) filter.category = req.query.category;
    if (req.query.condition && facilityConditions.includes(req.query.condition)) filter.condition = req.query.condition;
    if (req.query.search) {
      const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ name: new RegExp(escaped, "i") }, { location: new RegExp(escaped, "i") }, { responsible: new RegExp(escaped, "i") }];
    }
    const items = await schoolFacilityItemModel.find(filter).sort({ category: 1, name: 1 }).limit(2000);
    const summary = {};
    for (const item of items) {
      summary[item.category] ||= { items: 0, quantity: 0 };
      summary[item.category].items += 1;
      summary[item.category].quantity += item.quantity;
    }
    return res.json({ count: items.length, items, summary });
  } catch (error) {
    return handleError(res, error, "Unable to list facilities and equipment.");
  }
};

export const createFacilityItem = async (req, res) => {
  try {
    const item = await schoolFacilityItemModel.create({ ...cleanPayload(req.body || {}), createdBy: req.user._id });
    return res.status(201).json({ message: "Equipment item added.", item });
  } catch (error) {
    return handleError(res, error, "Unable to add equipment item.");
  }
};

export const updateFacilityItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) throw badRequest("Invalid item ID.");
    const item = await schoolFacilityItemModel.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Equipment item not found." });
    Object.assign(item, cleanPayload(req.body || {}, { partial: true }));
    await item.save();
    return res.json({ message: "Equipment item updated.", item });
  } catch (error) {
    return handleError(res, error, "Unable to update equipment item.");
  }
};

export const deleteFacilityItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) throw badRequest("Invalid item ID.");
    const item = await schoolFacilityItemModel.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Equipment item not found." });
    return res.json({ message: "Equipment item deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete equipment item.");
  }
};

// Insert the starter examples once (skips names that already exist).
export const seedFacilityExamples = async (req, res) => {
  try {
    const existing = new Set((await schoolFacilityItemModel.find().select("name")).map((i) => i.name));
    const toInsert = exampleItems.filter((i) => !existing.has(i.name)).map((i) => ({ ...i, createdBy: req.user._id }));
    if (toInsert.length) await schoolFacilityItemModel.insertMany(toInsert);
    return res.json({ message: `Added ${toInsert.length} example item(s).`, added: toInsert.length });
  } catch (error) {
    return handleError(res, error, "Unable to add example equipment.");
  }
};
