import { generateSchoolId } from "../../utils/schoolIds.js";
import { schoolVisitorModel } from "../../../models/school/schoolVisitor.model.js";

export const listVisitors = async (req, res) => {
  const filter = {};
  if (req.query.status && ["inside", "checked_out"].includes(req.query.status)) filter.status = req.query.status;
  const visitors = await schoolVisitorModel.find(filter).populate("host", "name employeeId").populate("student", "admissionNumber firstName lastName").populate("enteredBy", "name employeeId").sort({ checkedInAt: -1 }).limit(1000);
  return res.json({ visitors });
};

export const registerVisitor = async (req, res) => {
  try {
    const { fullName, phone, organization, purpose, host, student } = req.body || {};
    if (!fullName || !purpose) return res.status(400).json({ message: "Visitor name and visit purpose are required." });
    const visitor = await schoolVisitorModel.create({
      visitorNumber: await generateSchoolId("visitor", "visitor"), fullName, phone, organization, purpose,
      host: host || null, student: student || null, enteredBy: req.user._id,
    });
    return res.status(201).json({ message: "Visitor checked in. Issue this temporary badge:", visitor });
  } catch (error) { return res.status(500).json({ message: "Unable to register visitor." }); }
};

export const checkoutVisitor = async (req, res) => {
  const visitor = await schoolVisitorModel.findOneAndUpdate(
    { _id: req.params.id, status: "inside" },
    { $set: { status: "checked_out", checkedOutAt: new Date(), badgeReturned: Boolean(req.body?.badgeReturned) } },
    { new: true }
  );
  if (!visitor) return res.status(404).json({ message: "Visitor is not currently checked in." });
  return res.json({ message: "Visitor checked out.", visitor });
};

