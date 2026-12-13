const prisma = require('../src/config/prisma');

async function resetDatabase() {
  const tables = await prisma.$queryRaw`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'`;
  if (tables.length === 0) return;
  const names = tables.map((t) => `"${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
}

module.exports = { prisma, resetDatabase };
