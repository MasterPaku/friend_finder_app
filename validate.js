// src/middleware/validate.js
const Joi = require("joi");

/**
 * validate({ body: Joi.object(...), query: Joi.object(...), params: Joi.object(...) })
 * Validates only the parts you provide. Does NOT reassign req.query/req.params
 * (Express 5 getter-only). Instead, it mutates in place.
 */
const validate = (schemas = {}) => {
  // Build a single parent schema only for the parts provided
  const parts = {};
  if (schemas.body) parts.body = schemas.body;
  if (schemas.query) parts.query = schemas.query;
  if (schemas.params) parts.params = schemas.params;

  // If nothing to validate, just continue
  if (Object.keys(parts).length === 0) return (req, _res, next) => next();

  const topSchema = Joi.object(parts);

  // Helper to mutate an object without reassigning the getter
  const overwrite = (target, src) => {
    if (!src || typeof target !== "object" || target === null) return;
    // delete existing keys
    for (const k of Object.keys(target)) delete target[k];
    // copy validated keys
    Object.assign(target, src);
  };

  return (req, res, next) => {
    const candidate = {};
    if (schemas.body) candidate.body = req.body ?? {};
    if (schemas.query) candidate.query = req.query ?? {};
    if (schemas.params) candidate.params = req.params ?? {};

    const { error, value } = topSchema.validate(candidate, {
      abortEarly: false,
      allowUnknown: false, // block unexpected keys
      convert: true,       // coerce types (e.g., "10" -> 10)
      stripUnknown: true,  // remove unknown keys
    });

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        details: error.details.map((d) => d.message),
      });
    }

    // Mutate in place (don't reassign)
    if (schemas.body) overwrite(req.body, value.body);
    if (schemas.query) overwrite(req.query, value.query);
    if (schemas.params) overwrite(req.params, value.params);

    // Optional: expose validated container if controllers want it
    req.validated = value;

    next();
  };
};

module.exports = validate;
