require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const api = require("./src/routes");
const Payment = require("./src/models/Payment");
const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || "")
  .split(",").map(value => value.trim().replace(/\/$/, "")).filter(Boolean);
const apiPublicUrl = String(process.env.API_PUBLIC_URL || "").trim().replace(/\/$/, "");
app.set("trust proxy", 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'none'"], baseUri: ["'none'"], frameAncestors: ["'none'"], objectSrc: ["'none'"],
    connectSrc: ["'self'", "https://api.cloudinary.com", ...(apiPublicUrl ? [apiPublicUrl] : [])],
    imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
    scriptSrc: ["'self'"], styleSrc: ["'self'"],
  }}
}));
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, "");
    if (allowedOrigins.includes(normalized)) return callback(null, true);
    return callback(new Error("Origin not allowed by SurpriseX API CORS policy"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use((req, res, next) => {
  req.cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").filter(Boolean).map(part => {
    const index = part.indexOf("=");
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }));
  next();
});
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, max: 180, standardHeaders: true, legacyHeaders: false }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "SurpriseX API" }));
app.use("/api", api);
app.use((err, _req, res, _next) => {
  if (err.message === "Origin not allowed by SurpriseX API CORS policy") return res.status(403).json({ error: "This frontend origin is not allowed." });
  console.error("API error:", err.message);
  res.status(500).json({ error: "Unexpected server error." });
});

const port = process.env.PORT || 5000;
(async () => {
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
    if (!allowedOrigins.length) throw new Error("Set FRONTEND_URL or ALLOWED_ORIGINS to the deployed frontend URL");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");
    try { await Payment.collection.dropIndex("transactionId_1"); } catch {}
    await Payment.collection.createIndex({ transactionId: 1 }, {
      name: "transactionId_1", unique: true,
      partialFilterExpression: { transactionId: { $type: "string", $gt: "" } }
    });
    app.listen(port, () => console.log(`SurpriseX API listening on port ${port}`));
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
})();
