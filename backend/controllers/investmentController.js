const User = require('../models/User');
const Investment = require('../models/Investment');
const ReferralIncome = require('../models/ReferralIncome');
const ROIHistory = require('../models/ROIHistory');
const referralService = require('../services/referralService');

/**
 * POST /api/investments
 * Creates a new investment for the authenticated user.
 * Triggers referral level income distribution immediately.
 *
 * Body: { amount }
 * The plan is auto-selected based on the investment amount.
 */
const createInvestment = async (req, res, next) => {
  try {
    const { amount } = req.body;

    if (!amount || isNaN(amount) || Number(amount) < 100) {
      return res.status(400).json({ success: false, message: 'Minimum investment amount is 100.' });
    }

    const investAmount = Number(amount);

    // Auto-select plan based on amount
    const plan = Investment.getPlanByAmount(investAmount);

    const now = new Date();
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + plan.duration);

    // Create investment record
    const investment = await Investment.create({
      userId: req.user._id,
      amount: investAmount,
      planName: plan.name,
      planDuration: plan.duration,
      dailyROIPercent: plan.dailyROIPercent,
      startDate,
      endDate,
    });

    // Distribute referral level income up the tree (non-blocking — errors logged, not thrown)
    referralService.distributeReferralIncome(req.user._id, investment).catch((err) => {
      console.error('[referralService] Error distributing income:', err.message);
    });

    res.status(201).json({
      success: true,
      message: `Investment created under ${plan.name} plan.`,
      investment,
      plan: {
        name: plan.name,
        dailyROIPercent: plan.dailyROIPercent,
        duration: plan.duration,
        expectedTotalROI: ((investAmount * plan.dailyROIPercent) / 100) * plan.duration,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/investments
 * Returns all investments belonging to the authenticated user.
 * Supports ?status=active|completed|cancelled filter.
 */
const getUserInvestments = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const investments = await Investment.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    // Annotate with progress percentage
    const now = new Date();
    const annotated = investments.map((inv) => {
      const total = inv.planDuration;
      const elapsed = Math.min(
        Math.ceil((now - new Date(inv.startDate)) / (1000 * 60 * 60 * 24)),
        total
      );
      return {
        ...inv,
        daysElapsed: elapsed,
        progressPercent: Math.round((elapsed / total) * 100),
        expectedDailyROI: ((inv.amount * inv.dailyROIPercent) / 100).toFixed(2),
      };
    });

    res.status(200).json({ success: true, count: annotated.length, investments: annotated });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/investments/plans
 * Returns all available investment plan options.
 */
const getPlans = async (req, res, next) => {
  try {
    const plans = Investment.getPlans();
    res.status(200).json({ success: true, plans });
  } catch (error) {
    next(error);
  }
};

module.exports = { createInvestment, getUserInvestments, getPlans };
