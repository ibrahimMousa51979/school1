import mongoose from "mongoose";
import { generateSchoolId } from "../../utils/schoolIds.js";
import { schoolBusModel } from "../../../models/school/schoolBus.model.js";
import { schoolBusRouteModel } from "../../../models/school/schoolBusRoute.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { studentTransportModel } from "../../../models/school/studentTransport.model.js";
import { userModel } from "../../../models/user/user.model.js";
import { schoolBusTripEventModel } from "../../../models/school/schoolBusTripEvent.model.js";

const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));
const bad = (res, message, status = 400) => res.status(status).json({ message });

export const listBuses = async (_req, res) => {
  const buses = await schoolBusModel.find().populate("driver", "name employeeId phone").populate("supervisor", "name employeeId phone").populate("route", "name area").sort({ busNumber: 1 });
  return res.json({ buses });
};

export const createBus = async (req, res) => {
  try {
    const { busNumber, plateNumber, capacity, driver, supervisor, route, inspectionDue } = req.body || {};
    if (!busNumber || !plateNumber || !Number.isInteger(Number(capacity)) || Number(capacity) < 1) return bad(res, "Bus number, plate number, and positive capacity are required.");
    if (driver && !await userModel.exists({ _id: driver, role: "driver" })) return bad(res, "Choose an account with the driver role.");
    if (supervisor && !await userModel.exists({ _id: supervisor, role: "bus_supervisor" })) return bad(res, "Choose an account with the bus supervisor role.");
    if (route && !await schoolBusRouteModel.exists({ _id: route, active: true })) return bad(res, "Choose an active route.");
    const bus = await schoolBusModel.create({ busNumber, plateNumber, capacity: Number(capacity), driver: driver || null, supervisor: supervisor || null, route: route || null, inspectionDue: inspectionDue || null });
    return res.status(201).json({ bus });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? "Bus number or plate is already registered." : "Unable to create bus." });
  }
};

export const listBusRoutes = async (_req, res) => res.json({ routes: await schoolBusRouteModel.find().sort({ name: 1 }) });
export const createBusRoute = async (req, res) => {
  try {
    const { name, area, stops = [] } = req.body || {};
    if (!name || !Array.isArray(stops) || stops.some((stop) => !stop.name)) return bad(res, "Route name and valid named stops are required.");
    const orderedStops = stops.map((stop, index) => ({ name: String(stop.name).trim(), order: Number(stop.order) || index + 1, pickupTime: stop.pickupTime || "" })).sort((a, b) => a.order - b.order);
    const route = await schoolBusRouteModel.create({ name, area, stops: orderedStops });
    return res.status(201).json({ route });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: "Unable to create route." });
  }
};

export const assignStudentTransport = async (req, res) => {
  try {
    const { student, bus, route, stopName } = req.body || {};
    if (![student, bus, route].every(isId) || !stopName) return bad(res, "Student, bus, route, and stop are required.");
    const [studentRecord, busRecord, routeRecord] = await Promise.all([schoolStudentModel.findById(student), schoolBusModel.findById(bus), schoolBusRouteModel.findById(route)]);
    if (!studentRecord || !busRecord?.active || !routeRecord?.active || String(busRecord.route) !== String(route)) return bad(res, "Student, bus, and its active route must match.");
    const count = await studentTransportModel.countDocuments({ bus, active: true });
    const existing = await studentTransportModel.findOne({ student, active: true });
    if (!existing && count >= busRecord.capacity) return bad(res, "Bus is at capacity.");
    const assignment = await studentTransportModel.findOneAndUpdate({ student, active: true }, { $set: { bus, route, stopName, active: true } }, { new: true, upsert: true, runValidators: true });
    return res.status(201).json({ assignment });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: "Unable to assign student transport." });
  }
};

export const listStudentTransport = async (_req, res) => {
  const assignments = await studentTransportModel.find({ active: true }).populate("student", "admissionNumber firstName lastName").populate("bus", "busNumber plateNumber").populate("route", "name").sort({ createdAt: -1 }).limit(2000);
  return res.json({ assignments });
};

export const recordBusTripEvent = async (req, res) => {
  try {
    const { bus, student, direction, timestamp, method = "MANUAL" } = req.body || {};
    if (![bus, student].every(isId) || !["board", "alight"].includes(direction)) return bad(res, "Bus, student, and board/alight direction are required.");
    const assignment = await studentTransportModel.findOne({ bus, student, active: true });
    if (!assignment) return bad(res, "Student is not assigned to this bus.", 404);
    const event = await schoolBusTripEventModel.create({ bus, student, direction, timestamp: timestamp ? new Date(timestamp) : new Date(), method, recordedBy: req.user?._id || null });
    return res.status(201).json({ event });
  } catch (error) {
    return res.status(500).json({ message: "Unable to record bus movement." });
  }
};

export const listBusTripEvents = async (req, res) => {
  const filter = {};
  if (req.query.bus && isId(req.query.bus)) filter.bus = req.query.bus;
  if (req.query.date) {
    const day = new Date(req.query.date);
    if (Number.isFinite(day.getTime())) {
      const start = new Date(day); start.setHours(0, 0, 0, 0);
      const end = new Date(day); end.setHours(23, 59, 59, 999);
      filter.timestamp = { $gte: start, $lte: end };
    }
  }
  const events = await schoolBusTripEventModel.find(filter).populate("bus", "busNumber").populate("student", "admissionNumber firstName lastName").sort({ timestamp: -1 }).limit(2000);
  return res.json({ events });
};

export const listDriversAndBusSupervisors = async (_req, res) => {
  const [drivers, supervisors] = await Promise.all([
    userModel.find({ role: "driver" }).select("name employeeId phone"),
    userModel.find({ role: "bus_supervisor" }).select("name employeeId phone"),
  ]);
  return res.json({ drivers, supervisors });
};

