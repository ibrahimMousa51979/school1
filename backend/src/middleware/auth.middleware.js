import { t } from "../utils/i18n.js";
import jwt from "jsonwebtoken";
import { timingSafeEqual } from "node:crypto";
import { userModel } from "../../models/user/user.model.js";

export const authenticate = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    if (!token) return res.status(401).json({ message: t(req, "unauthorized") });
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Authentication is not configured." });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    const user = await userModel.findById(payload.sub).select("-password");
    if (!user) return res.status(401).json({ message: t(req, "unauthorized") });
    if (Number(payload.ver || 0) !== Number(user.tokenVersion || 0)) return res.status(401).json({ message: t(req, "unauthorized") });
    if (typeof user.salary === "number") {
      user.salary = { basic: user.salary, housingAllowance: 0, transportAllowance: 0, currency: "AED" };
    }
    if (!user.salary || typeof user.salary !== "object") {
      user.salary = { basic: 0, housingAllowance: 0, transportAllowance: 0, currency: "AED" };
    }
    if (!user.leaveBalance || typeof user.leaveBalance !== "object") {
      user.leaveBalance = { annual: 0, sick: 0, emergency: 0 };
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: t(req, "unauthorized") });
  }
};

export const authenticateAttendanceDevice = (req, res, next) => {
  const expected = process.env.ATTENDANCE_DEVICE_TOKEN || "";
  const provided = String(req.headers["x-device-token"] || "");
  if (!expected || !provided) return res.status(401).json({ message: "Attendance device is not authorized." });
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
    return res.status(401).json({ message: "Attendance device is not authorized." });
  }
  req.attendanceDevice = true;
  return next();
};

export const restrictTo = (...roles) => {
  const allowedRoles = roles
    .flat()
    .map((role) => String(role || "").trim().toLowerCase())
    .filter(Boolean);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: t(req, "unauthorized") });
    }

    const userRole = String(req.user.role || "").trim().toLowerCase();
    if (allowedRoles.length && !allowedRoles.includes(userRole)) {
      return res.status(403).json({ message: t(req, "forbidden") });
    }

    return next();
  };
};

