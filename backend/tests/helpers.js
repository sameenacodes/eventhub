const prisma = require('../src/config/prisma');

async function resetDatabase() {
  const tables = await prisma.$queryRaw`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'`;
  if (tables.length === 0) return;
  const names = tables.map((t) => `"${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
}

module.exports = { prisma, resetDatabase };

const jwt = require('jsonwebtoken');

async function createUser(overrides = {}) {
  const user = await prisma.user.create({
    data: { name: 'Test User', email: `user${Date.now()}${Math.random()}@example.com`, passwordHash: 'unused', ...overrides },
  });
  const token = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { user, token, auth: { Authorization: `Bearer ${token}` } };
}

module.exports.createUser = createUser;

const inDays = (days) => new Date(Date.now() + days * 86400000);

const eventInput = (overrides = {}) => ({
  eventCode: 'TECH-001',
  name: 'Tech Summit',
  description: 'A day of engineering talks',
  venue: 'Chennai Trade Centre',
  category: 'Technology',
  eventDate: inDays(30).toISOString(),
  ticketPrice: 499.5,
  totalSeats: 100,
  ...overrides,
});

// Inserts directly, so tests can also set up past or sold-out events.
function createEvent(overrides = {}) {
  const data = eventInput(overrides);
  return prisma.event.create({ data: { availableSeats: data.totalSeats, ...data } });
}

Object.assign(module.exports, { inDays, eventInput, createEvent });
