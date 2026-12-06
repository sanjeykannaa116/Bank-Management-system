'use strict';

const { formatAmount } = require('../utils/money');
const { AppError } = require('../utils/errors');

const MAX_DAYS = 366;
const MAX_ENTRIES = 1000;
const DAY_MS = 86400000;
const IST_OFFSET_MS = 330 * 60000;

/** Parses YYYY-MM-DD as an Asia/Kolkata calendar day; returns [startOfFrom, startOfDayAfterTo). */
function parseRange(from, to) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(from || '') || !re.test(to || '')) throw new AppError(400, 'INVALID_RANGE', 'from and to must be YYYY-MM-DD');
  const start = Date.parse(`${from}T00:00:00Z`) - IST_OFFSET_MS;
  const end = Date.parse(`${to}T00:00:00Z`) - IST_OFFSET_MS + DAY_MS;
  if (Number.isNaN(start) || Number.isNaN(end) || new Date(start + IST_OFFSET_MS).toISOString().slice(0, 10) !== from
    || new Date(end - DAY_MS + IST_OFFSET_MS).toISOString().slice(0, 10) !== to) throw new AppError(400, 'INVALID_RANGE', 'Invalid calendar date');
  if (end <= start) throw new AppError(400, 'INVALID_RANGE', 'from must not be after to');
  if ((end - start) / DAY_MS > MAX_DAYS) throw new AppError(400, 'INVALID_RANGE', `Range may not exceed ${MAX_DAYS} days`);
  return { start: new Date(start), end: new Date(end) };
}

const signed = (p) => (p.side === 'CREDIT' ? BigInt(p.amount) : -BigInt(p.amount));

/**
 * Builds a statement from the current balance and every transaction touching the account
 * on or after `start` (sorted oldest first). Balances are derived backwards from the
 * authoritative current balance, so only recent history is read. All arithmetic is BigInt.
 */
function buildStatement({ number, balance, start, end, txns }) {
  let afterEnd = 0n;
  const inRange = [];
  for (const t of txns) {
    for (const p of t.postings) {
      if (p.account !== number) continue;
      if (t.createdAt >= end) afterEnd += signed(p);
      else if (t.createdAt >= start) inRange.push({ t, p });
    }
  }
  if (inRange.length > MAX_ENTRIES) throw new AppError(422, 'STATEMENT_TOO_LARGE', `More than ${MAX_ENTRIES} entries; narrow the date range`);
  const closing = BigInt(balance) - afterEnd;
  let running = closing - inRange.reduce((s, e) => s + signed(e.p), 0n);
  const opening = running;
  let debits = 0n;
  let credits = 0n;
  const entries = inRange.map(({ t, p }) => {
    running += signed(p);
    if (p.side === 'DEBIT') debits += BigInt(p.amount); else credits += BigInt(p.amount);
    return { date: t.createdAt, reference: t.reference, type: t.type, reverses: t.reverses || null, side: p.side, amount: formatAmount(p.amount), balance: formatAmount(running) };
  });
  return {
    account: number, from: start, to: end,
    openingBalance: formatAmount(opening), totalDebits: formatAmount(debits), totalCredits: formatAmount(credits),
    closingBalance: formatAmount(closing), entries,
  };
}

const csvCell = (v) => {
  let s = v == null ? '' : String(v instanceof Date ? v.toISOString() : v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV export; cells that could be read as spreadsheet formulas are neutralised. */
function toCsv(st) {
  const rows = [['date', 'reference', 'type', 'reverses', 'side', 'amount', 'balance'],
    ...st.entries.map((e) => [e.date, e.reference, e.type, e.reverses, e.side, e.amount, e.balance])];
  return [`# account,${st.account},opening,${st.openingBalance},closing,${st.closingBalance}`, ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
}

module.exports = { parseRange, buildStatement, toCsv, MAX_ENTRIES };
