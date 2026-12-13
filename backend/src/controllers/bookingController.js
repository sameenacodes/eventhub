const bookingService = require('../services/bookingService');

async function book(req, res) {
  const booking = await bookingService.bookTickets(req.user.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

module.exports = { book };
