const prisma = require('../config/prisma');

const create = (data) => prisma.event.create({ data });
const findById = (id) => prisma.event.findUnique({ where: { id } });
const update = (id, data) => prisma.event.update({ where: { id }, data });
const remove = (id) => prisma.event.delete({ where: { id } });

// A single UPDATE with increments, so it cannot overwrite a simultaneous booking.
const addSeats = (id, seats) =>
  update(id, { totalSeats: { increment: seats }, availableSeats: { increment: seats } });

module.exports = { create, findById, update, remove, addSeats };
