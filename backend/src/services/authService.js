const bcrypt = require('bcrypt');
const users = require('../repositories/userRepository');
const AppError = require('../utils/AppError');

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

module.exports = { register, toPublicUser, hashPassword };
