const request = require('supertest');
const app = require('../src/app');
const { prisma, resetDatabase, createUser, createEvent, inDays } = require('./helpers');

let user;
beforeEach(async () => {
  await resetDatabase();
  user = await createUser();
});
afterAll(() => prisma.$disconnect());

const book = (id, body, who = user) => request(app).post(`/api/events/${id}/book`).set(who.auth).send(body);
const seatsLeft = async (id) => (await prisma.event.findUnique({ where: { id } })).availableSeats;

describe('POST /api/events/:id/book', () => {
  test.each([1, 3])('books %i ticket(s), stores the record and reduces seats', async (tickets) => {
    const event = await createEvent({ totalSeats: 10, ticketPrice: 199.99 });
    const res = await book(event.id, { tickets });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      eventId: event.id, tickets, unitPrice: 199.99, totalPrice: Math.round(19999 * tickets) / 100, status: 'CONFIRMED',
    });
    expect(Date.parse(res.body.booking.bookingDate)).not.toBeNaN();
    expect(await seatsLeft(event.id)).toBe(10 - tickets);
    expect(await prisma.booking.findFirst()).toMatchObject({ userId: user.user.id, tickets });
  });

  test('keeps the price paid when the event price changes later', async () => {
    const event = await createEvent({ ticketPrice: 100 });
    await book(event.id, { tickets: 2 });
    await prisma.event.update({ where: { id: event.id }, data: { ticketPrice: 999 } });
    const booking = await prisma.booking.findFirst();

    expect(Number(booking.unitPrice)).toBe(100);
    expect(Number(booking.totalPrice)).toBe(200);
  });

  test.each([0, -1, 1.5, '2', null, undefined])('rejects a ticket quantity of %p', async (tickets) => {
    const event = await createEvent({ totalSeats: 10 });
    const res = await book(event.id, { tickets });

    expect(res.status).toBe(400);
    expect(await seatsLeft(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  test.each([
    ['more tickets than are available', { totalSeats: 10, availableSeats: 2 }, 3, 'Only 2 seat(s) left'],
    ['a sold-out event', { totalSeats: 10, availableSeats: 0 }, 1, 'This event is sold out'],
    ['a past event', { eventDate: inDays(-1) }, 1, 'This event has already started'],
  ])('rejects %s without changing anything', async (_label, overrides, tickets, message) => {
    const event = await createEvent(overrides);
    const res = await book(event.id, { tickets });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe(message);
    expect(await seatsLeft(event.id)).toBe(event.availableSeats);
    expect(await prisma.booking.count()).toBe(0);
  });

  test('answers 404 for an event that does not exist', async () => {
    expect((await book(9999, { tickets: 1 })).status).toBe(404);
  });

  test('requires authentication', async () => {
    const event = await createEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  test('protects booking history: an event with bookings cannot be deleted', async () => {
    const event = await createEvent();
    await book(event.id, { tickets: 1 });
    const admin = await createUser({ role: 'ADMIN' });
    const res = await request(app).delete(`/api/events/${event.id}`).set(admin.auth);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An event with bookings cannot be deleted');
  });
});
