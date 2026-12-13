const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { databaseUrl } = require('./env');

// The session is pinned to UTC so timestamps are read the same on any machine.
const adapter = new PrismaPg({ connectionString: databaseUrl, options: '-c TimeZone=UTC' });

module.exports = new PrismaClient({ adapter });
