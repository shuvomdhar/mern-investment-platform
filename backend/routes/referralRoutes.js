const express = require('express');
const { getDirectReferrals, getReferralTree, getReferralIncome } = require('../controllers/referralController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

/** GET /api/referrals/direct — Direct (level 1) referrals */
router.get('/direct', getDirectReferrals);

/** GET /api/referrals/tree — Complete nested referral tree */
router.get('/tree', getReferralTree);

/** GET /api/referrals/income — Referral income history (paginated) */
router.get('/income', getReferralIncome);

module.exports = router;
