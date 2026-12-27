import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createServer } from "node:http";
import { dbConnection } from "./DB/dbConnection.js";
import schoolRouter from "./src/module/school/school.router.js";
import siteRouter from "./src/module/site/site.router.js";
import authRouter from "./src/module/auth/auth.router.js";
import { seedStandardSchoolSubjects } from "./src/utils/seedSchoolSubjects.js";
import { seedStandardSchoolStages } from "./src/utils/seedSchoolStages.js";
import { initChatSocket } from "./src/utils/chatSocket.js";

if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  console.error("JWT_SECRET must be set to a private random value of at least 32 characters in production.");
  process.exit(1);
}
const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const port = Number(process.env.PORT) || 3100;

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
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: [
          "'self'",
          process.env.FRONTEND_URL || "http://localhost:5174",
          "ws:",
          "wss:",
        ],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: true,
    crossOriginOpenerPolicy: true,
    crossOriginResourcePolicy: { policy: "same-site" },
    originAgentCluster: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    xContentTypeOptions: true,
    xDnsPrefetchControl: { allow: false },
    xFrameOptions: { action: "deny" },
    xXssProtection: true,
    permittedCrossDomainPolicies: false,
  })
);

app.use((req, res, next) => {
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

const configuredOrigins=(process.env.FRONTEND_URL||"").split(",").map(s=>s.trim()).filter(Boolean);
app.use(cors({ origin(origin,callback){
  if(!origin) return callback(null,true);
  if(configuredOrigins.includes(origin)) return callback(null,true);
  // Local development: localhost / 127.0.0.1 / LAN address on any port,
  // so opening the frontend via network IP does not cause "Network Error".
  try{const u=new URL(origin);const h=u.hostname;
    if(process.env.NODE_ENV==="production") return callback(new Error("Origin not allowed by CORS"));
    if(h==="localhost"||h==="127.0.0.1") return callback(null,true);
    if(/^192\.168\.\d+\.\d+$/.test(h)||/^10\.\d+\.\d+\.\d+$/.test(h)||/^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(h)) return callback(null,true);
  }catch{}
  return callback(new Error("Origin not allowed by CORS"));
}}));
app.use(express.json({ limit: "2mb" }));
// Block NoSQL operator / prototype-pollution keys in any client input.
const hasUnsafeKey=(v,d=0)=>{ if(!v||typeof v!=="object"||d>8) return d>8; return Object.entries(v).some(([k,val])=>k.startsWith("$")||k.includes(".")||k==="__proto__"||k==="constructor"||k==="prototype"||hasUnsafeKey(val,d+1)); };
app.use((req,res,next)=>{ if(hasUnsafeKey(req.body)||hasUnsafeKey(req.query)||hasUnsafeKey(req.params)) return res.status(400).json({message:"Invalid request data."}); next(); });
app.use("/auth", authLimiter);
app.use("/school", apiLimiter);
app.use("/site", apiLimiter);
app.get("/", (_req, res) => res.json({ name: "Al Rawda School API", status: "running" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/auth", authRouter);
app.use("/school", schoolRouter);
app.use("/site", siteRouter);
app.use((req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` }));
app.use((err, req, res, _next) => { const status = err.statusCode || err.status || 500; if (status >= 500) console.error(err); res.status(status).json({ message: status >= 500 ? "Internal Server Error" : err.message }); });

const httpServer = createServer(app);
initChatSocket(httpServer);

await dbConnection();
await seedStandardSchoolSubjects();
await seedStandardSchoolStages();
httpServer.listen(port, "0.0.0.0", () => console.log(`Al Rawda School API running on port ${port}`));
