const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Public — Registers a new user
 */
router.post(
  '/register',
  [
    body('fullName').notEmpty().withMessage('Full name is required').trim(),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('mobile').matches(/^[0-9]{10,15}$/).withMessage('Valid mobile number required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('referralCode').optional().trim(),
  ],
  register
);

/**
 * POST /api/auth/login
 * Public — Authenticates user and returns JWT
 */
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

/**
 * GET /api/auth/me
 * Protected — Returns current user profile
 */
router.get('/me', protect, getMe);

module.exports = router;
