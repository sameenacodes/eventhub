const request = require('supertest');
const app = require('../src/app');
const { prisma, resetDatabase, createUser, createEvent, inDays } = require('./helpers');

let user;
let admin;
const get = (url, who = user) => request(app).get(url).set(who.auth);
const names = (res) => res.body.events.map((event) => event.name);

beforeAll(async () => {
  await resetDatabase();
  user = await createUser();
  admin = await createUser({ role: 'ADMIN' });
  await createEvent({ eventCode: 'M1', name: 'Jazz Night', venue: 'Phoenix Hall', category: 'Music', ticketPrice: 800, eventDate: inDays(10) });
  await createEvent({ eventCode: 'T1', name: 'React Conf', venue: 'Trade Centre', category: 'Technology', ticketPrice: 1500, eventDate: inDays(20) });
  await createEvent({ eventCode: 'S1', name: 'City Marathon', venue: 'Marina Beach', category: 'Sports', ticketPrice: 200, eventDate: inDays(40) });
  await createEvent({ eventCode: 'P1', name: 'Past Jazz', venue: 'Phoenix Hall', category: 'Music', ticketPrice: 100, eventDate: inDays(-2) });
});
afterAll(() => prisma.$disconnect());

describe('GET /api/events', () => {
  test('lists only upcoming events, soonest first', async () => {
    const res = await get('/api/events');

    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Jazz Night', 'React Conf', 'City Marathon']);
  });

  test('paginates', async () => {
    const res = await get('/api/events?page=2&limit=2');

    expect(names(res)).toEqual(['City Marathon']);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  test('requires authentication', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  test('includes past events only for an admin who asks', async () => {
    expect(names(await get('/api/events?includePast=true', admin))).toContain('Past Jazz');
    expect((await get('/api/events?includePast=true')).status).toBe(403);
  });

  test.each(['page=0', 'limit=101', 'limit=abc'])('rejects %s', async (query) => {
    expect((await get(`/api/events?${query}`)).status).toBe(400);
  });
});

describe('GET /api/events/search', () => {
  const search = (params) => get(`/api/events/search?${new URLSearchParams(params)}`);

  test.each([
    ['name', { name: 'jazz' }, ['Jazz Night']],
    ['venue', { venue: 'trade' }, ['React Conf']],
    ['category', { category: 'sports' }, ['City Marathon']],
    ['date range', { dateFrom: inDays(15).toISOString(), dateTo: inDays(30).toISOString() }, ['React Conf']],
    ['price range', { minPrice: '500', maxPrice: '1000' }, ['Jazz Night']],
    ['combined filters', { category: 'Music', maxPrice: '100' }, []],
  ])('filters by %s', async (_label, params, expected) => {
    const res = await search(params);

    expect(res.status).toBe(200);
    expect(names(res)).toEqual(expected);
  });

  test.each([
    ['reversed price range', { minPrice: '10', maxPrice: '5' }],
    ['reversed date range', { dateFrom: inDays(5).toISOString(), dateTo: inDays(1).toISOString() }],
    ['invalid date', { dateFrom: 'soon' }],
  ])('rejects a %s', async (_label, params) => {
    expect((await search(params)).status).toBe(400);
  });
});

describe('GET /api/events/:id', () => {
  test('returns one event', async () => {
    const { id } = await prisma.event.findUnique({ where: { eventCode: 'M1' } });
    const res = await get(`/api/events/${id}`);

    expect(res.body.event).toMatchObject({ name: 'Jazz Night', ticketPrice: 800 });
  });

  test('answers 404 when it does not exist', async () => {
    expect((await get('/api/events/9999')).status).toBe(404);
  });
});
