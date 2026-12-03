'use strict';

// All money is held as integer minor units (paise) using BigInt. No floats.
const SCALE = 100n;
const AMOUNT_RE = /^(\d{1,15})(?:\.(\d{1,2}))?$/;

function parseAmount(input) {
  const str = typeof input === 'number' ? String(input) : input;
  if (typeof str !== 'string') throw new TypeError('Amount must be a string');
  const m = AMOUNT_RE.exec(str.trim());
  if (!m) throw new RangeError(`Invalid amount: ${input}`);
  const minor = BigInt(m[1]) * SCALE + BigInt((m[2] || '').padEnd(2, '0'));
  if (minor <= 0n) throw new RangeError('Amount must be positive');
  return minor;
}

function formatAmount(minor) {
  const v = BigInt(minor);
  const sign = v < 0n ? '-' : '';
  const abs = v < 0n ? -v : v;
  return `${sign}${abs / SCALE}.${String(abs % SCALE).padStart(2, '0')}`;
}

// Banker's rounding (round half to even) of numerator/denominator.
function divRound(num, den) {
  const q = num / den;
  const r = num % den;
  const twice = 2n * (r < 0n ? -r : r);
  if (twice > den || (twice === den && q % 2n !== 0n)) return q + (num < 0n ? -1n : 1n);
  return q;
}

module.exports = { parseAmount, formatAmount, divRound, SCALE };
