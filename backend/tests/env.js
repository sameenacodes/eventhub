require('dotenv').config({ quiet: true });

if (!process.env.TEST_DATABASE_URL?.split('?')[0].endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name ends in _test');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = 'test';
