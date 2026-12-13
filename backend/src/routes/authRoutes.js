const { Router } = require('express');
const controller = require('../controllers/authController');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const createAuthLimiter = require('../middleware/rateLimit');
const { authenticate } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../validators/authValidators');

const router = Router();

const limiter = createAuthLimiter(process.env.NODE_ENV === 'test' ? 1000 : 20);

router.get('/me', authenticate, asyncHandler(controller.me));
router.post('/login', limiter, validate(loginSchema), asyncHandler(controller.login));
router.post('/register', limiter, validate(registerSchema), asyncHandler(controller.register));

module.exports = router;
