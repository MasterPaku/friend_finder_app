// server.js

//TODO: Double chekc the session handling for logging in and registering , that it actually does track

/* Import Core Packages */
const express = require("express");
const setupSwagger = require("./config/swagger");
require("dotenv").config();
const http = require('http');
const { initWebSocketServer } = require('./utils/websocket-server');

/* Import Configs */
const connectDB = require("./config/db");

/* Import Middleware */
const cors = require("cors");

/* Import Routes */
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const activityRoutes = require("./routes/activity");
const interestRoutes = require("./routes/interest");
const messageRoutes = require('./routes/messages');
const activityMessageRoutes = require('./routes/activity-message');
const friendRoutes =  require('./routes/friends') ;
const adminRoutes = require("./routes/admin");
const categoriesRoute = require('./routes/categories');
const metricsRoutes = require('./routes/metrics');
const notificationRoutes = require('./routes/notifications');

/* Initialize Express App */
const app = express();
setupSwagger(app);

/* Global Middleware */
// TODO: This will only work for development. Update in production?
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());


app.use("/api/notifications", notificationRoutes);

/* ==== HTTP request logging (MOVE THIS ABOVE ROUTES) ==== */
const pinoHttp = require("pino-http");
const logger = require("./utils/logger");

app.use(
  pinoHttp({
    logger,
    autoLogging: true,
    customSuccessMessage: (req, res) => `${req.method} ${req.url} → ${res.statusCode}`,
    customErrorMessage: (req, res, err) =>
      `ERR ${req.method} ${req.url} → ${res.statusCode} :: ${err.message}`,
    customProps: (req) => ({
      userId: req.user?.id || null,
      ip: req.ip,
    }),
  })
);

//Daniel Wako
// --- SECURITY MIDDLEWARE START ---
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
// const mongoSanitize = require("express-mongo-sanitize");
//const xss = require("xss-clean");
const hpp = require("hpp");
const cookieParser = require("cookie-parser");

app.use(helmet());
app.disable("x-powered-by");
// behind reverse proxies (Heroku/Render/Nginx) so rate-limit & IPs work
app.set("trust proxy", 1);

// Strict CSP example: adapt to your CDNs
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
    },
  })
);

// Parsers with size limits
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// Protect against HTTP Param Pollution
app.use(hpp());

// Prevent NoSQL injections
// app.use(mongoSanitize());
// ---- Express 5-safe Mongo injection sanitizer (in-place) ----
const MONGO_FORBIDDEN = /^\$|^\./; // keys starting with $ or beginning with . (dot-keys)
function sanitizeInPlace(obj) {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    for (const item of obj) sanitizeInPlace(item);
    return;
  }
  for (const key of Object.keys(obj)) {
    if (MONGO_FORBIDDEN.test(key) || key.includes("..")) {
      delete obj[key];
      continue;
    }
    const val = obj[key];
    if (val && typeof val === "object") sanitizeInPlace(val);
  }
}

app.use((req, _res, next) => {
  // mutate existing objects; DO NOT reassign req.query/req.params on Express 5
  sanitizeInPlace(req.body);
  sanitizeInPlace(req.params);
  sanitizeInPlace(req.query);
  next();
});

// Basic XSS cleaning
//app.use(xss());

// CORS - restrict origins
app.use(
  cors({
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// // Rate limiter
// const maxReq = Number(process.env.RATE_LIMIT_MAX || 200);
// const apiLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: maxReq,
//   message: { message: "Too many requests, slow down." },
// });
// app.use("/api/", apiLimiter);
// // --- SECURITY MIDDLEWARE END ---

/* Health & root routes */
app.get("/", (req, res) => {
  res.send("<h1>Friend Finder API is running 🚀</h1>");
});

app.get("/api/health", (req, res) => {
  // include a simple heartbeat payload that’s useful in monitors
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* API Routes */
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/interest', interestRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/activity-message', activityMessageRoutes);
app.use('/api/friends', friendRoutes);
app.use("/api/admin", adminRoutes);
app.use('/api/categories', categoriesRoute);
app.use('/api/metrics', metricsRoutes);
app.use('/api/reports', require('./routes/reports'));


/* 404 handler (optional but helpful) */
app.use((req, res) => {
  req.log?.warn({ path: req.originalUrl }, "Route not found");
  res.status(404).json({ message: "Not found" });
});

/* Error handler (KEEP ONE; use the pino-aware one) */
app.use((err, req, res, next) => {
  (req.log || logger).error({ err }, "Unhandled error");
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

/* Process-level crash logs */
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "UNHANDLED REJECTION");
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "UNCAUGHT EXCEPTION");
  process.exit(1);
});

/* Connect to Database */
connectDB();

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket server
const wss = initWebSocketServer(server);

console.log('WebSocket server initialized');


/* Start Server */
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket server available at ws://localhost:${PORT}/ws`);
});
