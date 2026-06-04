const express = require('express');
const router = express.Router();
const { register, login, logout, me } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validate, registerSchema, loginSchema } = require('../validations/schemas');

router.post('/register', validate(registerSchema), register);
router.post('/login',    validate(loginSchema),    login);
router.post('/logout',   requireAuth,              logout);
router.get('/me',        requireAuth,              me);

module.exports = router;
