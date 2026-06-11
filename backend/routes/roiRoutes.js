const express = require('express');
const { getROIHistory } = require('../controllers/roiController');
const { protect } = require('../middleware/auth');

const router = express.Router();

/** GET /api/roi/history — Paginated ROI history */
router.get('/history', protect, getROIHistory);

module.exports = router;
