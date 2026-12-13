const prisma = require('../config/prisma');
const bookings = require('../repositories/bookingRepository');
const events = require('../repositories/eventRepository');
const AppError = require('../utils/AppError');
const { toEventResponse } = require('./eventService');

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

// Takes the seats and records the booking in one transaction. The seat update only matches while
// enough seats remain, and PostgreSQL re-checks that condition after waiting for any other
// transaction holding the row, so two buyers can never take the same seat.
async function bookTickets(userId, eventId, tickets) {
  return prisma.$transaction(async (tx) => {
    const reserved = await events.reserveSeats(eventId, tickets, new Date(), tx);
    const event = await events.findById(eventId, tx);
    if (!reserved) throw rejectionReason(event);

    // The row stays locked until commit, so this is the price at the moment of booking.
    const booking = await bookings.create(
      { userId, eventId, tickets, unitPrice: event.ticketPrice, totalPrice: event.ticketPrice.mul(tickets) },
      tx,
    );
    return toBookingResponse(booking);
  });
}

async function listMyBookings(userId) {
  const rows = await bookings.findByUser(userId);
  return rows.map(({ event, ...booking }) => ({
    ...toBookingResponse(booking),
    event: toEventResponse(event),
  }));
}

function cancellationRefusal(booking) {
  if (!booking) return new AppError(404, 'Booking not found');
  return new AppError(409, booking.status === 'CANCELLED'
    ? 'This booking is already cancelled'
    : 'Bookings cannot be cancelled after the event has started');
}

// Flipping the status is the guard: only one request can move CONFIRMED to CANCELLED,
// so the seats are returned exactly once.
async function cancelBooking(userId, bookingId) {
  return prisma.$transaction(async (tx) => {
    const cancelled = await bookings.markCancelled(bookingId, userId, new Date(), tx);
    // Looked up by owner, so other people's bookings are indistinguishable from missing ones.
    const booking = await bookings.findOwned(bookingId, userId, tx);
    if (!cancelled) throw cancellationRefusal(booking);

    await events.releaseSeats(booking.eventId, booking.tickets, tx);
    return toBookingResponse(booking);
  });
}

module.exports = { listMyBookings, cancelBooking, bookTickets, toBookingResponse };
