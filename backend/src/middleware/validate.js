'use strict';

const { AppError } = require('../utils/errors');

// Zod schema validation; rejects unknown keys and any "$"-prefixed operator payloads.
const validate = (schema) => (req, _res, next) => {
  const result = schema.strict().safeParse(req.body);
  if (!result.success) {
    return next(new AppError(400, 'VALIDATION_ERROR', result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')));
  }
  req.body = result.data;
  return next();
};

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.code, message: err.message });
  if (err?.code === 11000) return res.status(409).json({ error: 'DUPLICATE', message: 'Resource already exists' });
  console.error(err);
  return res.status(500).json({ error: 'INTERNAL', message: 'Something went wrong' });
}

module.exports = { validate, errorHandler };
