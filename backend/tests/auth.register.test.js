const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, resetDatabase } = require('./helpers');

const valid = { name: 'Asha', email: 'asha@example.com', password: 'Str0ngPass!' };
const register = (body) => request(app).post('/api/auth/register').send(body);

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/register', () => {
  test('creates a user and never returns the password or its hash', async () => {
    const res = await register(valid);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  test('stores a bcrypt hash instead of the password', async () => {
    await register(valid);
    const user = await prisma.user.findUnique({ where: { email: valid.email } });

    expect(user.passwordHash).not.toBe(valid.password);
    await expect(bcrypt.compare(valid.password, user.passwordHash)).resolves.toBe(true);
  });

  test('rejects a duplicate email regardless of letter case', async () => {
    await register(valid);
    const res = await register({ ...valid, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Email is already registered');
  });

  test.each([
    ['invalid email', { ...valid, email: 'not-an-email' }],
    ['missing name', { email: valid.email, password: valid.password }],
    ['missing email', { name: valid.name, password: valid.password }],
    ['missing password', { name: valid.name, email: valid.email }],
    ['short password', { ...valid, password: 'short' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await register(body);

    expect(res.status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });

  test('ignores an attempt to register as ADMIN', async () => {
    const res = await register({ ...valid, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });
});
