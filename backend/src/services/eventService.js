const events = require('../repositories/eventRepository');
const AppError = require('../utils/AppError');

const toEventResponse = ({ ticketPrice, ...event }) => ({ ...event, ticketPrice: Number(ticketPrice) });

function translateDatabaseError(error) {
  if (error.code === 'P2002') return new AppError(409, 'An event with this code already exists');
  if (error.code === 'P2025') return new AppError(404, 'Event not found');
  if (error.code === 'P2003') return new AppError(409, 'An event with bookings cannot be deleted');
  return error;
}

async function run(operation) {
  try {
    return await operation();
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

const createEvent = async (input) =>
  toEventResponse(await run(() => events.create({ ...input, availableSeats: input.totalSeats })));

const updateEvent = async (id, input) => toEventResponse(await run(() => events.update(id, input)));

const addSeats = async (id, seats) => toEventResponse(await run(() => events.addSeats(id, seats)));

const deleteEvent = (id) => run(() => events.remove(id));

function buildFilter({ name, venue, category, dateFrom, dateTo, minPrice, maxPrice, includePast }) {
  const contains = (value) => (value ? { contains: value, mode: 'insensitive' } : undefined);
  const conditions = [
    { name: contains(name) },
    { venue: contains(venue) },
    { category: category ? { equals: category, mode: 'insensitive' } : undefined },
    { eventDate: { gte: dateFrom, lte: dateTo } },
    { ticketPrice: { gte: minPrice, lte: maxPrice } },
  ];
  if (!includePast) conditions.push({ eventDate: { gt: new Date() } });
  return { AND: conditions };
}

async function listEvents(query, user) {
  if (query.includePast && user.role !== 'ADMIN') {
    throw new AppError(403, 'You do not have permission to do this');
  }
  const { page, limit } = query;
  const [rows, total] = await events.findPage(buildFilter(query), { skip: (page - 1) * limit, take: limit });
  return {
    events: rows.map(toEventResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getEvent(id) {
  const event = await events.findById(id);
  if (!event) throw new AppError(404, 'Event not found');
  return toEventResponse(event);
}

module.exports = { listEvents, getEvent, createEvent, updateEvent, addSeats, deleteEvent, toEventResponse };
