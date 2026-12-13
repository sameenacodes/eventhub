const rateLimit = require('express-rate-limit');

const createAuthLimiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
  });

module.exports = createAuthLimiter;
