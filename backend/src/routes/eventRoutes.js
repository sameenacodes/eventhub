const { Router } = require('express');
const controller = require('../controllers/eventController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const handle = require('../utils/asyncHandler');
const schemas = require('../validators/eventValidators');
const bookingController = require('../controllers/bookingController');
const { bookingSchema } = require('../validators/bookingValidators');

const router = Router();
const adminOnly = requireRole('ADMIN');
const byId = validate(schemas.idParamSchema, 'params');

router.use(authenticate);

router.get('/', validate(schemas.listSchema, 'query'), handle(controller.list));
router.get('/search', validate(schemas.searchSchema, 'query'), handle(controller.list));
router.get('/:id', byId, handle(controller.getOne));
router.post('/', adminOnly, validate(schemas.createEventSchema), handle(controller.create));
router.put('/:id', adminOnly, byId, validate(schemas.updateEventSchema), handle(controller.update));
router.delete('/:id', adminOnly, byId, handle(controller.remove));
router.post('/:id/add-seats', adminOnly, byId, validate(schemas.addSeatsSchema), handle(controller.addSeats));

router.post('/:id/book', byId, validate(bookingSchema), handle(bookingController.book));

module.exports = router;
