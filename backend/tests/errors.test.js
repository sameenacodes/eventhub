const request = require('supertest');
const app = require('../src/app');

const post = (body) => request(app).post('/api/auth/login').set('Content-Type', 'application/json').send(body);

describe('bad requests', () => {
  test('malformed JSON gets 400', async () => {
    expect((await post('{"email":')).status).toBe(400);
  });

  test('an oversized body gets 413, not 500', async () => {
    const res = await post(JSON.stringify({ email: 'a'.repeat(20000) }));

    expect(res.status).toBe(413);
    expect(res.body.message).toBe('Request body is too large');
  });

  test('unknown routes get 404', async () => {
    expect((await request(app).get('/api/nope')).status).toBe(404);
  });
});
