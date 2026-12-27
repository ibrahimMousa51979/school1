import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dbConnection } from "./DB/dbConnection.js";
import schoolRouter from "./src/module/school/school.router.js";
import siteRouter from "./src/module/site/site.router.js";
import authRouter from "./src/module/auth/auth.router.js";
import { seedStandardSchoolSubjects } from "./src/utils/seedSchoolSubjects.js";
import { seedStandardSchoolStages } from "./src/utils/seedSchoolStages.js";
import { initChatSocket } from "./src/utils/chatSocket.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.resolve(__dirname, "../frontend/dist");
const hasFrontendBuild = fs.existsSync(path.join(frontendDist, "index.html"));

if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  console.warn("Warning: JWT_SECRET is not set to a 32+ character value. Set JWT_SECRET in your environment for full authentication security.");
}

const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const port = Number(process.env.PORT) || 3000;

// General API rate limiter: 1000 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

// Stricter limiter for auth endpoints: 20 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts, please try again later." },
});

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    xFrameOptions: false,
    originAgentCluster: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    xContentTypeOptions: true,
    xDnsPrefetchControl: { allow: false },
    permittedCrossDomainPolicies: false,
  })
);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

const configuredOrigins = [
  ...(process.env.FRONTEND_URL || "").split(","),
  ...(process.env.APP_URL || "").split(","),
].map((s) => s.trim()).filter(Boolean);

app.use(cors((req, callback) => {
  const origin = req.headers.origin;
  if (!origin) return callback(null, { origin: true });
  if (!configuredOrigins.length) return callback(null, { origin: true });
  if (configuredOrigins.includes(origin)) return callback(null, { origin: true });
  try {
    const u = new URL(origin);
    const requestHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase();
    // Always allow same-origin requests (e.g., module scripts/assets and /api calls served by this server)
    if (requestHost && u.host.toLowerCase() === requestHost) return callback(null, { origin: true });
    if (process.env.NODE_ENV !== "production") return callback(null, { origin: true });
  } catch {}
  return callback(new Error("Origin not allowed by CORS"));
}));

app.use(express.json({ limit: "2mb" }));

// Block NoSQL operator / prototype-pollution keys in any client input.
const hasUnsafeKey = (v, d = 0) => {
  if (!v || typeof v !== "object" || d > 8) return d > 8;
  return Object.entries(v).some(([k, val]) => k.startsWith("$") || k.includes(".") || k === "__proto__" || k === "constructor" || k === "prototype" || hasUnsafeKey(val, d + 1));
};
app.use((req, res, next) => {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return res.status(400).json({ message: "Invalid request data." });
  }
  next();
});

app.use(["/auth", "/api/auth"], authLimiter);
app.use(["/school", "/api/school"], apiLimiter);
app.use(["/site", "/api/site"], apiLimiter);

app.get(["/health", "/api/health"], (_req, res) => res.json({ status: "ok" }));
app.get("/api", (_req, res) => res.json({ name: "Al Rawda School API", status: "running" }));

app.use(["/auth", "/api/auth"], authRouter);
app.use(["/school", "/api/school"], schoolRouter);
app.use(["/site", "/api/site"], siteRouter);

if (hasFrontendBuild) {
  app.use(express.static(frontendDist));
  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/auth/") || req.path.startsWith("/school/") || req.path.startsWith("/site/") || req.path.startsWith("/socket.io")) {
      return next();
    }
    return res.sendFile(path.join(frontendDist, "index.html"));
  });
} else {
  app.get("/", (_req, res) => res.json({ name: "Al Rawda School API", status: "running" }));
}

app.use((req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` }));

// Graceful fallback when MongoDB is offline
app.use((err, req, res, next) => {
  const msg = String(err?.message || "");
  if (
    err?.name === "MongooseError" ||
    err?.name === "MongoNetworkError" ||
    err?.name === "MongoServerSelectionError" ||
    err?.name === "MongoNotConnectedError" ||
    msg.includes("buffering timed out") ||
    msg.includes("before initial connection") ||
    msg.includes("Client must be connected")
  ) {
    console.warn("[AI Studio] Database offline — returning mock empty response");
    if (req.method === "GET") {
      return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
    }
    return res.status(503).json({ message: "Service temporarily unavailable (database offline)" });
  }
  const status = err.statusCode || err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ message: status >= 500 ? "Internal Server Error" : err.message });
});

const httpServer = createServer(app);
initChatSocket(httpServer);

const dbConnected = await dbConnection();
if (dbConnected) {
  try {
    await seedStandardSchoolSubjects();
    await seedStandardSchoolStages();
  } catch (err) {
    console.warn("Skipping initial seed:", err.message);
  }
}

httpServer.listen(port, "0.0.0.0", () => console.log(`Al Rawda School server running on port ${port}`));
