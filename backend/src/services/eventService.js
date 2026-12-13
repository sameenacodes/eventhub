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

module.exports = { createEvent, updateEvent, addSeats, deleteEvent, toEventResponse };
