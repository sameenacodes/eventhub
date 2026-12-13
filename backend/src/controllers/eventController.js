const eventService = require('../services/eventService');

async function create(req, res) {
  res.status(201).json({ event: await eventService.createEvent(req.body) });
}

async function update(req, res) {
  res.json({ event: await eventService.updateEvent(req.params.id, req.body) });
}

async function remove(req, res) {
  await eventService.deleteEvent(req.params.id);
  res.status(204).end();
}

async function addSeats(req, res) {
  res.json({ event: await eventService.addSeats(req.params.id, req.body.seats) });
}

async function list(req, res) {
  res.json(await eventService.listEvents(req.query, req.user));
}

async function getOne(req, res) {
  res.json({ event: await eventService.getEvent(req.params.id) });
}

module.exports = { list, getOne, create, update, remove, addSeats };
