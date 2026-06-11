const Investment = require('../models/Investment');
const ROIHistory = require('../models/ROIHistory');
const User = require('../models/User');

/**
 * processAllROI — Daily ROI Calculation Engine
 *
 * This function is the core business logic for crediting daily ROI
 * to all users with active investments. It is designed to be IDEMPOTENT:
 *
 *   - Uses insertMany with `ordered: false` so duplicate key errors
 *     (from the unique compound index on `(investmentId, date)`) are
 *     silently skipped, NOT thrown.
 *   - Uses bulkWrite with $inc operations that only execute for
 *     investments whose ROI was actually inserted (not duplicates).
 *   - Marks investments as "completed" if their endDate has passed.
 *
 * FLOW:
 *   1. Fetch all active investments where endDate >= today.
 *   2. Compute daily ROI for each: amount × dailyROIPercent / 100.
 *   3. Attempt to insert ROIHistory records (dupes fail silently).
 *   4. Aggregate inserted ROIs per user.
 *   5. Bulk-update walletBalance + totalROIEarned + investment.totalROIPaid.
 *   6. Mark expired investments as "completed".
 *
 * @param {Date} [processDate=today] - The date to process ROI for
 * @returns {Object} Summary of the processing run
 */
const processAllROI = async (processDate) => {
  const today = processDate || new Date();
  // Normalize to midnight UTC for consistent date keys
  const dateKey = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  console.log(`[roiService] Processing ROI for date: ${dateKey.toISOString().split('T')[0]}`);

  // ─── Step 1: Fetch all active investments ──────────────────────────────────
  const activeInvestments = await Investment.find({
    status: 'active',
    startDate: { $lte: dateKey },
    endDate: { $gte: dateKey },
  }).lean();

  if (activeInvestments.length === 0) {
    console.log('[roiService] No active investments to process.');
    return { processed: 0, skipped: 0, errors: 0 };
  }

  console.log(`[roiService] Found ${activeInvestments.length} active investments.`);

  // ─── Step 2: Build ROI history records ─────────────────────────────────────
  const roiRecords = activeInvestments.map((inv) => ({
    userId: inv.userId,
    investmentId: inv._id,
    amount: parseFloat(((inv.amount * inv.dailyROIPercent) / 100).toFixed(2)),
    dailyROIPercent: inv.dailyROIPercent,
    date: dateKey,
    status: 'credited',
  }));

  // ─── Step 3: Insert with ordered:false (duplicates skip silently) ──────────
  let insertResult;
  try {
    insertResult = await ROIHistory.insertMany(roiRecords, { ordered: false });
  } catch (err) {
    // BulkWriteError with code 11000 = some duplicates. That's expected.
    if (err.code === 11000 || (err.writeErrors && err.writeErrors.length > 0)) {
      // Extract successfully inserted docs
      insertResult = err.insertedDocs || [];
      const dupeCount = err.writeErrors ? err.writeErrors.length : 0;
      console.log(`[roiService] ${insertResult.length} new ROI records inserted, ${dupeCount} duplicates skipped.`);
    } else {
      throw err; // unexpected error
    }
  }

  const inserted = Array.isArray(insertResult) ? insertResult : [];

  if (inserted.length === 0) {
    console.log('[roiService] All ROI already processed for today. Idempotency check passed.');
    return { processed: 0, skipped: roiRecords.length, errors: 0 };
  }

  // ─── Step 4: Aggregate per user ────────────────────────────────────────────
  const userCredits = {}; // { userId: totalROI }
  const investmentCredits = {}; // { investmentId: roiAmount }

  inserted.forEach((record) => {
    const uid = record.userId.toString();
    const iid = record.investmentId.toString();
    userCredits[uid] = (userCredits[uid] || 0) + record.amount;
    investmentCredits[iid] = (investmentCredits[iid] || 0) + record.amount;
  });

  // ─── Step 5: Bulk-update users ─────────────────────────────────────────────
  const userOps = Object.entries(userCredits).map(([userId, totalROI]) => ({
    updateOne: {
      filter: { _id: userId },
      update: {
        $inc: {
          walletBalance: totalROI,
          totalROIEarned: totalROI,
        },
      },
    },
  }));

  if (userOps.length > 0) {
    await User.bulkWrite(userOps);
    console.log(`[roiService] Updated wallets for ${userOps.length} users.`);
  }

  // Update totalROIPaid on each investment
  const invOps = Object.entries(investmentCredits).map(([invId, roi]) => ({
    updateOne: {
      filter: { _id: invId },
      update: { $inc: { totalROIPaid: roi } },
    },
  }));

  if (invOps.length > 0) {
    await Investment.bulkWrite(invOps);
  }

  // ─── Step 6: Mark expired investments as completed ─────────────────────────
  const expiredResult = await Investment.updateMany(
    { status: 'active', endDate: { $lt: dateKey } },
    { $set: { status: 'completed' } }
  );

  if (expiredResult.modifiedCount > 0) {
    console.log(`[roiService] Marked ${expiredResult.modifiedCount} investments as completed.`);
  }

  const summary = {
    processed: inserted.length,
    skipped: roiRecords.length - inserted.length,
    usersUpdated: userOps.length,
    expiredInvestments: expiredResult.modifiedCount,
    errors: 0,
  };

  console.log('[roiService] Processing complete:', summary);
  return summary;
};

module.exports = { processAllROI };
