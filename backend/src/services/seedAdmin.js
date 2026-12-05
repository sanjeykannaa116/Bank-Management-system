'use strict';

// Pure (DB-free) validation for the first-admin bootstrap, unit-testable without packages.
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

/** Mirrors utils/password.js: 10-128 chars with upper, lower and digit. */
function isStrongPassword(p) {
  return typeof p === 'string' && p.length >= 10 && p.length <= 128
    && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
}

/** Reads BMS_ADMIN_* from an env object. Returns { error } or { value }. Never echoes the password. */
function parseSeedEnv(env) {
  const email = typeof env.BMS_ADMIN_EMAIL === 'string' ? env.BMS_ADMIN_EMAIL.trim().toLowerCase() : '';
  const name = typeof env.BMS_ADMIN_NAME === 'string' && env.BMS_ADMIN_NAME.trim() ? env.BMS_ADMIN_NAME.trim() : 'Administrator';
  const password = env.BMS_ADMIN_PASSWORD;
  if (!EMAIL.test(email)) return { error: 'BMS_ADMIN_EMAIL is missing or invalid' };
  if (name.length < 2 || name.length > 120) return { error: 'BMS_ADMIN_NAME must be 2-120 characters' };
  if (!isStrongPassword(password)) return { error: 'BMS_ADMIN_PASSWORD must be 10-128 chars with upper, lower and digit' };
  return { value: { email, name, password } };
}

module.exports = { parseSeedEnv, isStrongPassword };
