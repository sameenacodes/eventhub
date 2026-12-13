const prisma = require('../config/prisma');

// `db` lets a caller run the same query inside its own transaction.
const create = (data, db = prisma) => db.booking.create({ data });

const findOwned = (id, userId, db = prisma) => db.booking.findFirst({ where: { id, userId } });

const findByUser = (userId) =>
  prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: [{ bookingDate: 'desc' }, { id: 'desc' }],
  });

// Matches only the owner's CONFIRMED booking for an event that has not started.
const markCancelled = async (id, userId, now, db = prisma) => {
  const { count } = await db.booking.updateMany({
    where: { id, userId, status: 'CONFIRMED', event: { eventDate: { gt: now } } },
    data: { status: 'CANCELLED' },
  });
  return count === 1;
};

module.exports = { create, findOwned, findByUser, markCancelled };
