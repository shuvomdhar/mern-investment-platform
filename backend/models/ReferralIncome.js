const mongoose = require('mongoose');

/**
 * ReferralIncome Schema
 * Records every referral/level income event:
 *   - WHO earned it (receiverId)
 *   - WHO triggered it (generatorId — made an investment)
 *   - At which referral level (1 = direct referral, 2 = their referral, etc.)
 */
const referralIncomeSchema = new mongoose.Schema(
  {
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Receiver user reference is required'],
    },
    generatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Generator user reference is required'],
    },
    investmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Investment',
      required: true,
    },
    level: {
      type: Number,
      required: [true, 'Referral level is required'],
      min: 1,
      max: 5,
    },
    amount: {
      type: Number,
      required: [true, 'Income amount is required'],
      min: 0,
    },
    percentage: {
      type: Number, // e.g. 5 for 5%
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────
referralIncomeSchema.index({ receiverId: 1, date: -1 });
referralIncomeSchema.index({ generatorId: 1 });
referralIncomeSchema.index({ investmentId: 1 }); // lookup all income from one investment

module.exports = mongoose.model('ReferralIncome', referralIncomeSchema);
