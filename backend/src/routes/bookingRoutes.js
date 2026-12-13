const { Router } = require('express');
const controller = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const handle = require('../utils/asyncHandler');
const { idParamSchema } = require('../validators/eventValidators');

const router = Router();

router.use(authenticate);
router.get('/me', handle(controller.listMine));
router.post('/:id/cancel', validate(idParamSchema, 'params'), handle(controller.cancel));

module.exports = router;
