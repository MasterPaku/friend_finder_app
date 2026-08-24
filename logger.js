// src/utils/logger.js
const pino = require("pino");

const isDev = process.env.NODE_ENV !== "production";

// Pretty print in dev; JSON in prod (good for log shippers)
const logger = pino(
  isDev
    ? { level: process.env.LOG_LEVEL || "info", transport: { target: "pino-pretty", options: { colorize: true } } }
    : { level: process.env.LOG_LEVEL || "info" }
);

module.exports = logger;
