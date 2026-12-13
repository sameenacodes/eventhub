const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const users = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Invalid or expired token');
  }

  // The role is read from the database, never trusted from the token or request.
  const user = await users.findById(Number(payload.sub));
  if (!user) throw new AppError(401, 'Invalid or expired token');
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
});

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : next(new AppError(403, 'You do not have permission to do this'));

module.exports = { authenticate, requireRole };
