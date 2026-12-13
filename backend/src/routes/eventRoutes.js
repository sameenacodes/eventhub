const { Router } = require('express');
const controller = require('../controllers/eventController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const handle = require('../utils/asyncHandler');
const schemas = require('../validators/eventValidators');

const router = Router();
const adminOnly = requireRole('ADMIN');
const byId = validate(schemas.idParamSchema, 'params');

router.use(authenticate);

router.post('/', adminOnly, validate(schemas.createEventSchema), handle(controller.create));
router.put('/:id', adminOnly, byId, validate(schemas.updateEventSchema), handle(controller.update));
router.delete('/:id', adminOnly, byId, handle(controller.remove));
router.post('/:id/add-seats', adminOnly, byId, validate(schemas.addSeatsSchema), handle(controller.addSeats));

module.exports = router;
