const express = require('express');
const { createInvestment, getUserInvestments, getPlans } = require('../controllers/investmentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

/** POST /api/investments — Create a new investment */
router.post('/', createInvestment);

/** GET /api/investments — List user's investments */
router.get('/', getUserInvestments);

/** GET /api/investments/plans — Get available plans */
router.get('/plans', getPlans);

module.exports = router;
