const request = require('supertest');
const app = require('../src/app');
const { prisma, resetDatabase, createUser, createEvent } = require('./helpers');

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

// Sends real parallel HTTP requests against a real PostgreSQL database.
async function bookInParallel(eventId, buyers, tickets) {
  const users = await Promise.all(Array.from({ length: buyers }, () => createUser()));
  const responses = await Promise.all(
    users.map((user) => request(app).post(`/api/events/${eventId}/book`).set(user.auth).send({ tickets })),
  );
  return responses.map((response) => response.status).sort();
}

const state = async (eventId) => ({
  seats: (await prisma.event.findUnique({ where: { id: eventId } })).availableSeats,
  bookings: await prisma.booking.count(),
});

describe('concurrent booking', () => {
  test('two buyers cannot both take the last 2 seats', async () => {
    const event = await createEvent({ totalSeats: 2 });

    expect(await bookInParallel(event.id, 2, 2)).toEqual([201, 409]);
    expect(await state(event.id)).toEqual({ seats: 0, bookings: 1 });
  });

  test('ten buyers for 5 seats produce exactly 5 bookings', async () => {
    const event = await createEvent({ totalSeats: 5 });
    const statuses = await bookInParallel(event.id, 10, 1);

    expect(statuses).toEqual([...Array(5).fill(201), ...Array(5).fill(409)]);
    expect(await state(event.id)).toEqual({ seats: 0, bookings: 5 });
  });
});
