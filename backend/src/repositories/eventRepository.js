const prisma = require('../config/prisma');

const create = (data) => prisma.event.create({ data });
const findById = (id) => prisma.event.findUnique({ where: { id } });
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

module.exports = { findPage, create, findById, update, remove, addSeats };
