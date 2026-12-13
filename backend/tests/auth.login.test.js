const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { prisma, resetDatabase } = require('./helpers');

const account = { name: 'Asha', email: 'asha@example.com', password: 'Str0ngPass!' };
const login = (body) => request(app).post('/api/auth/login').send(body);
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

beforeEach(async () => {
  await resetDatabase();
  await request(app).post('/api/auth/register').send(account);
});
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/login', () => {
  test('returns a JWT that unlocks protected endpoints', async () => {
    const res = await login({ email: account.email, password: account.password });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: account.email, role: 'USER' });
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const profile = await me(res.body.token);
    expect(profile.status).toBe(200);
    expect(profile.body.user.email).toBe(account.email);
  });

  test.each([
    ['incorrect password', { email: account.email, password: 'WrongPass1!' }],
    ['unknown email', { email: 'nobody@example.com', password: account.password }],
  ])('answers 401 with the same message for %s', async (_label, body) => {
    const res = await login(body);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  test('rejects a missing password with 400', async () => {
    expect((await login({ email: account.email })).status).toBe(400);
  });
});

describe('protected endpoints', () => {
  test('rejects a request without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Authentication required');
  });

  test.each([
    ['garbage', 'not-a-token'],
    ['wrongly signed', jwt.sign({ sub: '1' }, 'another-secret')],
    ['expired', jwt.sign({ sub: '1', exp: 1 }, process.env.JWT_SECRET || 'x')],
  ])('rejects a %s token', async (_label, token) => {
    const res = await me(token);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid or expired token');
  });

  test('rejects a valid token whose user no longer exists', async () => {
    const res = await me(jwt.sign({ sub: '9999' }, process.env.JWT_SECRET));

    expect(res.status).toBe(401);
  });
});

describe('authentication rate limit', () => {
  test('blocks further attempts with 429 once the limit is reached', async () => {
    const createAuthLimiter = require('../src/middleware/rateLimit');
    const limited = express().post('/x', createAuthLimiter(2), (req, res) => res.sendStatus(200));

    await request(limited).post('/x');
    await request(limited).post('/x');
    expect((await request(limited).post('/x')).status).toBe(429);
  });
});
