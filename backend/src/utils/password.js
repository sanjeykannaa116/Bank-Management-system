'use strict';

const { z } = require('zod');

// At least 10 chars with upper, lower and digit.
const passwordSchema = z.string().min(10).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/);

module.exports = { passwordSchema };
