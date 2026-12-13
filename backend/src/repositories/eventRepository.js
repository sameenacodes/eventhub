const prisma = require('../config/prisma');

const create = (data) => prisma.event.create({ data });
const findById = (id, db = prisma) => db.event.findUnique({ where: { id } });
const update = (id, data) => prisma.event.update({ where: { id }, data });
const remove = (id) => prisma.event.delete({ where: { id } });

// A single UPDATE with increments, so it cannot overwrite a simultaneous booking.
const addSeats = (id, seats) =>
  update(id, { totalSeats: { increment: seats }, availableSeats: { increment: seats } });

const findPage = (where, { skip, take }) =>
  prisma.$transaction([
    // id breaks ties so that pages never overlap.
    prisma.event.findMany({ where, skip, take, orderBy: [{ eventDate: 'asc' }, { id: 'asc' }] }),
    prisma.event.count({ where }),
  ]);

// Takes seats only while enough remain and the event has not started.
const reserveSeats = async (id, seats, now, db = prisma) => {
  const { count } = await db.event.updateMany({
    where: { id, eventDate: { gt: now }, availableSeats: { gte: seats } },
    data: { availableSeats: { decrement: seats } },
  });
  return count === 1;
};

const releaseSeats = (id, seats, db = prisma) =>
  db.event.update({ where: { id }, data: { availableSeats: { increment: seats } } });

module.exports = { reserveSeats, releaseSeats, findPage, create, findById, update, remove, addSeats };
