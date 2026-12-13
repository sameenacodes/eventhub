const users = require('../repositories/userRepository');
const { hashPassword } = require('./authService');
const { registerSchema } = require('../validators/authValidators');

async function seedAdmin({ ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD }) {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding');
  }
  const { name, email, password } = registerSchema.parse({
    name: ADMIN_NAME || 'Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  const existing = await users.findByEmail(email);
  if (existing?.role === 'ADMIN') return existing;
  if (existing) throw new Error('ADMIN_EMAIL already belongs to a normal user');

  return users.create({ name, email, passwordHash: await hashPassword(password), role: 'ADMIN' });
}

module.exports = seedAdmin;
