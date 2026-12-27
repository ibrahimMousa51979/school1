import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { dbConnection } from "../DB/dbConnection.js";
import { userModel } from "../models/user/user.model.js";

const required = ["ADMIN_NAME", "ADMIN_EMAIL", "ADMIN_EMPLOYEE_ID", "ADMIN_PASSWORD", "JWT_SECRET"];
const missing = required.filter((key) => !String(process.env[key] || "").trim());
try {
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  if (process.env.ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  if (process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters; set a private random value in .env.");
  await dbConnection();
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const employeeId = process.env.ADMIN_EMPLOYEE_ID.trim();
  if (await userModel.exists({ $or: [{ email }, { employeeId }] })) throw new Error("An account already uses this admin email or employee ID.");
  await userModel.create({ name: process.env.ADMIN_NAME.trim(), email, employeeId, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: "admin", jobTitle: "School Administrator", department: "School Administration", phone: process.env.ADMIN_PHONE || "+971505840457" });
  console.log(`Administrator account created for ${email}.`);
} catch (error) {
  console.error("Could not create administrator account:", error.message);
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }
