const mongoose = require('mongoose');

/**
 * ROIHistory Schema
 * Records each daily ROI credit event for an investment.
 *
 * IDEMPOTENCY GUARANTEE:
 *   The compound unique index on (investmentId, date) ensures that even if
 *   the cron job runs multiple times on the same day, only ONE ROI record
 *   is created per investment per day. Duplicate inserts are rejected by
 *   MongoDB at the database level.
 */
const roiHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    investmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Investment',
      required: [true, 'Investment reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'ROI amount is required'],
      min: [0, 'ROI amount cannot be negative'],
    },
    dailyROIPercent: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['credited', 'pending', 'failed'],
      default: 'credited',
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────

/**
 * CRITICAL: This unique compound index is the primary safeguard against
 * double-crediting. The cron job uses insertMany with ordered:false so
 * duplicate key errors are silently skipped without aborting the batch.
 */
roiHistorySchema.index(
  { investmentId: 1, date: 1 },
  { unique: true, name: 'unique_roi_per_investment_per_day' }
);

roiHistorySchema.index({ userId: 1, date: -1 });   // for user ROI history queries
roiHistorySchema.index({ date: -1 });               // for admin/cron queries

module.exports = mongoose.model('ROIHistory', roiHistorySchema);
