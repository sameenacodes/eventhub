const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

const toBookingResponse = ({ unitPrice, totalPrice, ...booking }) => ({
  ...booking,
  unitPrice: Number(unitPrice),
  totalPrice: Number(totalPrice),
});

function rejectionReason(event) {
  if (!event) return new AppError(404, 'Event not found');
  if (event.eventDate <= new Date()) return new AppError(409, 'This event has already started');
  if (event.availableSeats === 0) return new AppError(409, 'This event is sold out');
  return new AppError(409, `Only ${event.availableSeats} seat(s) left`);
}

// Takes the seats and records the booking in one transaction. The UPDATE only matches while
// enough seats remain, and PostgreSQL re-checks that condition after waiting for any other
// transaction holding the row, so two buyers can never take the same seat.
async function bookTickets(userId, eventId, tickets) {
  return prisma.$transaction(async (tx) => {
    const reserved = await tx.event.updateMany({
      where: { id: eventId, eventDate: { gt: new Date() }, availableSeats: { gte: tickets } },
      data: { availableSeats: { decrement: tickets } },
    });
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (reserved.count === 0) throw rejectionReason(event);

    // The row stays locked until commit, so this is the price at the moment of booking.
    const booking = await tx.booking.create({
      data: { userId, eventId, tickets, unitPrice: event.ticketPrice, totalPrice: event.ticketPrice.mul(tickets) },
    });
    return toBookingResponse(booking);
  });
}

module.exports = { bookTickets, toBookingResponse };
