const mongoose = require('mongoose');

/**
 * Investment Plans
 * Hardcoded plan configurations. Each plan defines duration and daily ROI %.
 */
const INVESTMENT_PLANS = {
  STARTER: {
    name: 'Starter',
    duration: 30,       // days
    dailyROIPercent: 0.5,
    minAmount: 100,
    maxAmount: 4999,
  },
  GROWTH: {
    name: 'Growth',
    duration: 60,
    dailyROIPercent: 0.8,
    minAmount: 5000,
    maxAmount: 24999,
  },
  PREMIUM: {
    name: 'Premium',
    duration: 90,
    dailyROIPercent: 1.0,
    minAmount: 25000,
    maxAmount: Infinity,
  },
};

/**
 * Investment Schema
 * Represents a single investment made by a user under a specific plan.
 */
const investmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Investment amount is required'],
      min: [100, 'Minimum investment is 100'],
    },
    planName: {
      type: String,
      required: [true, 'Plan name is required'],
      enum: ['Starter', 'Growth', 'Premium'],
    },
    planDuration: {
      type: Number, // total days
      required: true,
    },
    dailyROIPercent: {
      type: Number,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: true,
    },
    totalROIPaid: {
      type: Number,
      default: 0, // cumulative ROI already credited to user
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────
investmentSchema.index({ userId: 1, status: 1 });
investmentSchema.index({ status: 1, endDate: 1 }); // for cron queries

// ─── Statics ───────────────────────────────────────────────────────────────

/**
 * Get plan details by investment amount.
 * Automatically selects the correct plan tier.
 * @param {number} amount
 * @returns {object} plan config
 */
investmentSchema.statics.getPlanByAmount = function (amount) {
  if (amount >= INVESTMENT_PLANS.PREMIUM.minAmount) return INVESTMENT_PLANS.PREMIUM;
  if (amount >= INVESTMENT_PLANS.GROWTH.minAmount) return INVESTMENT_PLANS.GROWTH;
  return INVESTMENT_PLANS.STARTER;
};

/**
 * Get all available plan details (for frontend display).
 */
investmentSchema.statics.getPlans = function () {
  return Object.values(INVESTMENT_PLANS);
};

module.exports = mongoose.model('Investment', investmentSchema);
module.exports.INVESTMENT_PLANS = INVESTMENT_PLANS;
