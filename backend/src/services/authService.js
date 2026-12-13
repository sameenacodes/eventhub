const bcrypt = require('bcrypt');
const users = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const SALT_ROUNDS = 12;

const toPublicUser = ({ id, name, email, role }) => ({ id, name, email, role });
const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

async function register({ name, email, password }) {
  try {
    const user = await users.create({ name, email, passwordHash: await hashPassword(password) });
    return toPublicUser(user);
  } catch (error) {
    // The unique index decides, so two simultaneous sign-ups cannot both succeed.
    if (error.code === 'P2002') throw new AppError(409, 'Email is already registered');
    throw error;
  }
}

async function login({ email, password }) {
  const user = await users.findByEmail(email);
  const matches = user && (await bcrypt.compare(password, user.passwordHash));
  // One message for both cases, so the API does not reveal which emails exist.
  if (!matches) throw new AppError(401, 'Invalid email or password');

  const token = jwt.sign({ sub: String(user.id) }, jwtSecret, { expiresIn: jwtExpiresIn });
  return { token, user: toPublicUser(user) };
}

module.exports = { register, login, toPublicUser, hashPassword };
