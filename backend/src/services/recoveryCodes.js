'use strict';

const crypto = require('node:crypto');

// Ambiguity-free alphabet (no 0/O/1/I/L). 10 chars ≈ 50 bits each: high entropy, so a fast hash is adequate.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const COUNT = 10;

function newCode() {
  let s = '';
  for (let i = 0; i < 10; i += 1) s += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return `${s.slice(0, 5)}-${s.slice(5)}`;
}

/** Canonical form: uppercase, separators/spaces removed. Returns null if malformed. */
function normalize(code) {
  if (typeof code !== 'string') return null;
  const c = code.toUpperCase().replace(/[\s-]/g, '');
  return c.length === 10 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

function hashCode(code) {
  const c = normalize(code);
  return c && crypto.createHash('sha256').update(c).digest('hex');
}

/** Returns plaintext codes (shown once) and their hashes (stored). */
function generate(count = COUNT) {
  const codes = Array.from({ length: count }, newCode);
  return { codes, hashes: codes.map(hashCode) };
}

module.exports = { generate, hashCode, normalize, COUNT };
