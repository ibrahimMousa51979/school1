import mongoose from "mongoose";
import { contactInquiryModel } from "../../../models/site/contactInquiry.model.js";

const clientBuckets = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS = 5;

function allowedToSubmit(ip) {
  const now = Date.now();
  const bucket = clientBuckets.get(ip);
  if (!bucket || now - bucket.start >= WINDOW_MS) {
    clientBuckets.set(ip, { start: now, count: 1 });
    if (clientBuckets.size > 5000) {
      for (const [key, value] of clientBuckets) if (now - value.start >= WINDOW_MS) clientBuckets.delete(key);
    }
    return true;
  }
  if (bucket.count >= MAX_SUBMISSIONS) return false;
  bucket.count += 1;
  return true;
}

export const submitContactInquiry = async (req, res) => {
  try {
    // Honeypot field for simple automated form submissions.
    if (String(req.body?.website || "").trim()) return res.status(201).json({ message: "Thank you. Your message has been received." });
    if (!allowedToSubmit(req.ip || "unknown")) return res.status(429).json({ message: "Please wait before sending another message." });
    const fullName = String(req.body?.fullName || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const phone = String(req.body?.phone || "").trim();
    const message = String(req.body?.message || "").trim();
    const source = String(req.body?.source || "").trim();
    if (fullName.length < 2 || fullName.length > 120) return res.status(400).json({ message: "Enter a name between 2 and 120 characters." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ message: "Enter a valid email address." });
    if (phone.length > 32) return res.status(400).json({ message: "Phone number is too long." });
    if (message.length < 10 || message.length > 3000) return res.status(400).json({ message: "Message must be between 10 and 3000 characters." });
    if (!["organization", "school"].includes(source)) return res.status(400).json({ message: "Choose a valid contact destination." });
    await contactInquiryModel.create({ fullName, email, phone, message, source });
    return res.status(201).json({ message: "Thank you. Your message has been received." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to send your message right now." });
  }
};

export const listContactInquiries = async (req, res) => {
  const filter = req.user.role === "school_admin" ? { source: "school" } : {};
  if (req.query.status && ["new", "read", "resolved"].includes(req.query.status)) filter.status = req.query.status;
  const inquiries = await contactInquiryModel.find(filter).populate("reviewedBy", "name employeeId").sort({ createdAt: -1 }).limit(500);
  return res.json({ inquiries });
};

export const updateContactInquiry = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) return res.status(400).json({ message: "Invalid message ID." });
  const status = String(req.body?.status || "");
  if (!["read", "resolved"].includes(status)) return res.status(400).json({ message: "Choose read or resolved status." });
  const filter = { _id: req.params.id };
  if (req.user.role === "school_admin") filter.source = "school";
  const inquiry = await contactInquiryModel.findOneAndUpdate(filter, { $set: { status, reviewedBy: req.user._id, reviewedAt: new Date() } }, { new: true }).populate("reviewedBy", "name employeeId");
  if (!inquiry) return res.status(404).json({ message: "Contact message not found." });
  return res.json({ inquiry });
};
