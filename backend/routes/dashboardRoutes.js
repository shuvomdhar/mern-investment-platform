const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

const router = express.Router();

/** GET /api/dashboard — Aggregated financial summary */
router.get('/', protect, getDashboard);

module.exports = router;
