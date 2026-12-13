const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Rebuilds the test database from the real migration files before each run.
module.exports = async () => {
  require('./env');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');

  const dir = path.join(__dirname, '..', 'prisma', 'migrations');
  const migrations = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
  for (const name of migrations) {
    const file = path.join(dir, name, 'migration.sql');
    if (fs.existsSync(file)) await client.query(fs.readFileSync(file, 'utf8'));
  }
  await client.end();
};
