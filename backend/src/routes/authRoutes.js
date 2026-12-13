const { Router } = require('express');
const controller = require('../controllers/authController');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { registerSchema } = require('../validators/authValidators');

const router = Router();

router.post('/register', validate(registerSchema), asyncHandler(controller.register));

module.exports = router;
