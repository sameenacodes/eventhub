const request = require('supertest');
const app = require('../src/app');
const { prisma, resetDatabase, createUser, createEvent, eventInput, inDays } = require('./helpers');

let admin;
let user;
beforeEach(async () => {
  await resetDatabase();
  admin = await createUser({ role: 'ADMIN' });
  user = await createUser();
});
afterAll(() => prisma.$disconnect());

const create = (who, body = eventInput()) => request(app).post('/api/events').set(who.auth).send(body);
const update = (who, id, body) => request(app).put(`/api/events/${id}`).set(who.auth).send(body);
const remove = (who, id) => request(app).delete(`/api/events/${id}`).set(who.auth);
const addSeats = (who, id, seats) =>
  request(app).post(`/api/events/${id}/add-seats`).set(who.auth).send({ seats });

describe('create event', () => {
  test('lets an admin create an event with all seats available', async () => {
    const res = await create(admin);

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      eventCode: 'TECH-001', ticketPrice: 499.5, totalSeats: 100, availableSeats: 100,
    });
  });

  test('forbids a normal user', async () => {
    expect((await create(user)).status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  test('requires authentication', async () => {
    expect((await request(app).post('/api/events').send(eventInput())).status).toBe(401);
  });

  test('rejects a duplicate event code regardless of letter case', async () => {
    await create(admin);
    const res = await create(admin, eventInput({ eventCode: 'tech-001', name: 'Other' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An event with this code already exists');
  });

  test.each([
    ['a missing name', { name: undefined }],
    ['a missing venue', { venue: '  ' }],
    ['a negative price', { ticketPrice: -1 }],
    ['a price with three decimals', { ticketPrice: 10.999 }],
    ['zero seats', { totalSeats: 0 }],
    ['fractional seats', { totalSeats: 10.5 }],
    ['an invalid date', { eventDate: 'tomorrow' }],
    ['a past date', { eventDate: inDays(-1).toISOString() }],
    ['a non-http image URL', { imageUrl: 'javascript:alert(1)' }],
  ])('rejects %s', async (_label, override) => {
    expect((await create(admin, eventInput(override))).status).toBe(400);
  });
});

describe('update event', () => {
  const details = (overrides) => {
    const { totalSeats, ...rest } = eventInput(overrides);
    return rest;
  };

  test('lets an admin update the details but not the seat counts', async () => {
    const event = await createEvent();
    const res = await update(admin, event.id, { ...details({ name: 'Renamed' }), availableSeats: 5000 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ name: 'Renamed', availableSeats: 100 });
  });

  test('rejects changing the code to one that already exists', async () => {
    await createEvent({ eventCode: 'A-1' });
    const second = await createEvent({ eventCode: 'B-2' });
    const res = await update(admin, second.id, details({ eventCode: 'A-1' }));

    expect(res.status).toBe(409);
  });

  test('forbids a normal user', async () => {
    const event = await createEvent();
    expect((await update(user, event.id, details())).status).toBe(403);
  });

  test('answers 404 for an unknown event and 400 for a bad id', async () => {
    expect((await update(admin, 999, details())).status).toBe(404);
    expect((await update(admin, 'abc', details())).status).toBe(400);
  });
});

describe('delete event', () => {
  test('lets an admin delete an event without bookings', async () => {
    const event = await createEvent();

    expect((await remove(admin, event.id)).status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  test('forbids a normal user', async () => {
    const event = await createEvent();

    expect((await remove(user, event.id)).status).toBe(403);
    expect(await prisma.event.count()).toBe(1);
  });

  test('answers 404 for an unknown event', async () => {
    expect((await remove(admin, 999)).status).toBe(404);
  });
});

describe('add seats', () => {
  test('increases total and available seats', async () => {
    const event = await createEvent({ totalSeats: 10, availableSeats: 3 });
    const res = await addSeats(admin, event.id, 5);

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ totalSeats: 15, availableSeats: 8 });
  });

  test.each([0, -3, 1.5, '5'])('rejects %p seats', async (seats) => {
    const event = await createEvent();
    expect((await addSeats(admin, event.id, seats)).status).toBe(400);
  });

  test('forbids a normal user', async () => {
    const event = await createEvent();
    expect((await addSeats(user, event.id, 5)).status).toBe(403);
  });

  test('answers 404 for an unknown event', async () => {
    expect((await addSeats(admin, 999, 5)).status).toBe(404);
  });
});

describe('database constraints', () => {
  test.each([-1, 101])('the database itself refuses %p available seats', async (availableSeats) => {
    await expect(createEvent({ totalSeats: 100, availableSeats })).rejects.toThrow(/events_available_seats_check|check constraint/i);
  });
});

describe('rescheduling', () => {
  const body = (eventDate) => {
    const { totalSeats, ...details } = eventInput({ eventDate });
    return details;
  };

  test('rejects moving an event into the past', async () => {
    const event = await createEvent();
    const res = await update(admin, event.id, body(inDays(-1).toISOString()));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A new event date must be in the future');
  });

  test('still allows editing a past event when its date is unchanged', async () => {
    const event = await createEvent({ eventDate: inDays(-3) });
    const res = await update(admin, event.id, body(event.eventDate));

    expect(res.status).toBe(200);
  });
});
