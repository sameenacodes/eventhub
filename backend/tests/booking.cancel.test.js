const request = require('supertest');
const app = require('../src/app');
const { prisma, resetDatabase, createUser, createEvent, inDays } = require('./helpers');

let owner;
let other;
beforeEach(async () => {
  await resetDatabase();
  owner = await createUser();
  other = await createUser();
});
afterAll(() => prisma.$disconnect());

const book = async (who, event, tickets = 2) =>
  (await request(app).post(`/api/events/${event.id}/book`).set(who.auth).send({ tickets })).body.booking;
const cancel = (who, id) => request(app).post(`/api/bookings/${id}/cancel`).set(who.auth);
const mine = (who) => request(app).get('/api/bookings/me').set(who.auth);
const seatsLeft = async (id) => (await prisma.event.findUnique({ where: { id } })).availableSeats;
const statusOf = async (id) => (await prisma.booking.findUnique({ where: { id } })).status;

describe('GET /api/bookings/me', () => {
  test('returns only my bookings, with event details', async () => {
    const event = await createEvent({ name: 'Tech Summit', ticketPrice: 250 });
    const booking = await book(owner, event);
    await book(other, event, 1);
    const res = await mine(owner);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0]).toMatchObject({
      id: booking.id, tickets: 2, totalPrice: 500, status: 'CONFIRMED',
      bookingDate: booking.bookingDate,
      event: { name: 'Tech Summit', venue: 'Chennai Trade Centre' },
    });
  });

  test('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  test('cancels the booking and restores the seats', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const booking = await book(owner, event, 4);
    const res = await cancel(owner, booking.id);

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('CANCELLED');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  test('does not let another user (or an admin) cancel it', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const booking = await book(owner, event);
    const admin = await createUser({ role: 'ADMIN' });

    expect((await cancel(other, booking.id)).status).toBe(404);
    expect((await cancel(admin, booking.id)).status).toBe(404);
    expect(await seatsLeft(event.id)).toBe(8);
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
  });

  test('refuses a second cancellation and restores seats only once', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const booking = await book(owner, event);
    await cancel(owner, booking.id);
    const res = await cancel(owner, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('This booking is already cancelled');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  test('restores seats once when cancel requests arrive together', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const booking = await book(owner, event);
    const results = await Promise.all(Array.from({ length: 5 }, () => cancel(owner, booking.id)));

    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  test('refuses to cancel once the event has started', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const booking = await book(owner, event);
    await prisma.event.update({ where: { id: event.id }, data: { eventDate: inDays(-1) } });
    const res = await cancel(owner, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Bookings cannot be cancelled after the event has started');
    expect(await seatsLeft(event.id)).toBe(8);
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
  });

  test('answers 404 for an unknown booking', async () => {
    expect((await cancel(owner, 9999)).status).toBe(404);
  });
});
