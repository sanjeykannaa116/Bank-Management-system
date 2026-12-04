'use strict';

// Pure (DB-free) so it can be unit-tested without MongoDB.
/**
 * Maker-checker rule: a pending request may only be decided by a different staff member.
 * Returns an error code, or null when the decision is allowed.
 */
function checkDecision(request, checkerId) {
  if (!request) return 'NOT_FOUND';
  if (request.status !== 'PENDING') return 'ALREADY_DECIDED';
  if (String(request.maker) === String(checkerId)) return 'SELF_APPROVAL';
  return null;
}

module.exports = { checkDecision };
