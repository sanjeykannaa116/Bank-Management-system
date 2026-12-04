'use strict';

require('dotenv').config();

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var ${name}`);
  return v;
}

module.exports = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: required('MONGO_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  // Number of reverse-proxy hops in front of the app (0 = none). Wrong values let clients spoof req.ip.
  trustProxy: Number.parseInt(process.env.TRUST_PROXY ?? '0', 10) || 0,
  mfaEncKey: process.env.MFA_ENC_KEY,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
