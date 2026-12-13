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

async function updateEvent(id, input) {
  const current = await events.findById(id);
  if (!current) throw new AppError(404, 'Event not found');
  // Compared to the minute, because the edit form does not carry seconds.
  const toMinute = (date) => Math.floor(date.getTime() / 60000);
  const moved = toMinute(input.eventDate) !== toMinute(current.eventDate);
  if (moved && input.eventDate <= new Date()) {
    throw new AppError(400, 'A new event date must be in the future');
  }
  return toEventResponse(await run(() => events.update(id, input)));
}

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
