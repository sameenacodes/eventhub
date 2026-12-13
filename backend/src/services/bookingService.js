const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

const toBookingResponse = ({ unitPrice, totalPrice, ...booking }) => ({
  ...booking,
  unitPrice: Number(unitPrice),
  totalPrice: Number(totalPrice),
});

function assertBookable(event, tickets) {
  if (!event) throw new AppError(404, 'Event not found');
  if (event.eventDate <= new Date()) throw new AppError(409, 'This event has already started');
  if (event.availableSeats === 0) throw new AppError(409, 'This event is sold out');
  if (event.availableSeats < tickets) throw new AppError(409, `Only ${event.availableSeats} seat(s) left`);
}

async function bookTickets(userId, eventId, tickets) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  assertBookable(event, tickets);

  const booking = await prisma.booking.create({
    data: { userId, eventId, tickets, unitPrice: event.ticketPrice, totalPrice: event.ticketPrice.mul(tickets) },
  });
  await prisma.event.update({ where: { id: eventId }, data: { availableSeats: { decrement: tickets } } });

  return toBookingResponse(booking);
}

module.exports = { bookTickets, toBookingResponse };
