const request = require('supertest');
const express = require('express');
const { prisma, resetDatabase, createUser } = require('./helpers');

function adminOnlyApp() {
  const { authenticate, requireRole } = require('../src/middleware/auth');
  const { errorHandler } = require('../src/middleware/errorHandler');
  return express()
    .get('/admin', authenticate, requireRole('ADMIN'), (req, res) => res.sendStatus(200))
    .use(errorHandler);
}

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('role authorization', () => {
  test('lets an ADMIN through', async () => {
    const { auth } = await createUser({ role: 'ADMIN' });
    expect((await request(adminOnlyApp()).get('/admin').set(auth)).status).toBe(200);
  });

  test('answers 403 to a normal USER', async () => {
    const { auth } = await createUser();
    expect((await request(adminOnlyApp()).get('/admin').set(auth)).status).toBe(403);
  });
});
