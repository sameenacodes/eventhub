const bookingService = require('../services/bookingService');

async function book(req, res) {
  const booking = await bookingService.bookTickets(req.user.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

async function listMine(req, res) {
  res.json({ bookings: await bookingService.listMyBookings(req.user.id) });
}

async function cancel(req, res) {
  res.json({ booking: await bookingService.cancelBooking(req.user.id, req.params.id) });
}

module.exports = { book, listMine, cancel };
