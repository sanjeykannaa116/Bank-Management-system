'use strict';

const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const { AppError } = require('../utils/errors');

// A token with scope 'mfa_enroll' (issued after an admin MFA reset) may only reach MFA enrollment routes.
const verifyBearer = (allowEnrollScope) => (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'UNAUTHENTICATED', 'Login required'));
  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role, scope: payload.scope };
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
  }
  if (payload.scope === 'mfa_enroll' && !allowEnrollScope) {
    return next(new AppError(403, 'MFA_REENROLL_REQUIRED', 'Set up MFA again before continuing'));
  }
  return next();
};

const authenticate = verifyBearer(false);
const authenticateForEnrollment = verifyBearer(true);

const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));

module.exports = { authenticate, authenticateForEnrollment, authorize };
