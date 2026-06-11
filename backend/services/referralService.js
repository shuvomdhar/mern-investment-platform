const User = require('../models/User');
const ReferralIncome = require('../models/ReferralIncome');

/**
 * LEVEL INCOME CONFIGURATION
 * Level 1 = direct referrer, Level 5 = 5th ancestor in the chain.
 * Percentage is applied to the investment amount.
 */
const LEVEL_RATES = [
  { level: 1, percent: 5 },   // 5% of investment to direct referrer
  { level: 2, percent: 3 },   // 3% to 2nd-level referrer
  { level: 3, percent: 2 },   // 2% to 3rd-level referrer
  { level: 4, percent: 1 },   // 1% to 4th-level referrer
  { level: 5, percent: 0.5 }, // 0.5% to 5th-level referrer
];

/**
 * distributeReferralIncome
 *
 * Traverses the referral chain upward from the investing user and credits
 * level-based income to each ancestor. Only active accounts receive income.
 *
 * FLOW:
 *   1. Start from the investor's `referredBy` parent.
 *   2. For each level (1–5), compute income = investmentAmount × level%.
 *   3. Create a ReferralIncome record.
 *   4. Update the parent's walletBalance + totalLevelIncomeEarned via $inc.
 *   5. Move to the next ancestor. Stop if chain ends early.
 *
 * @param {ObjectId} investorId - ID of the user who made the investment
 * @param {Object} investment  - The investment document (with _id, amount)
 */
const distributeReferralIncome = async (investorId, investment) => {
  try {
    // Fetch the investor to get their referredBy link
    let currentUser = await User.findById(investorId).select('referredBy').lean();

    if (!currentUser || !currentUser.referredBy) {
      console.log('[referralService] No referrer found. Skipping level income.');
      return;
    }

    let parentId = currentUser.referredBy;

    for (const { level, percent } of LEVEL_RATES) {
      if (!parentId) break; // chain ended before reaching this level

      const parent = await User.findById(parentId).select('referredBy accountStatus').lean();
      if (!parent) break; // parent no longer exists

      // Only credit active accounts
      if (parent.accountStatus === 'active') {
        const incomeAmount = parseFloat(((investment.amount * percent) / 100).toFixed(2));

        // Create referral income record
        await ReferralIncome.create({
          receiverId: parentId,
          generatorId: investorId,
          investmentId: investment._id,
          level,
          amount: incomeAmount,
          percentage: percent,
        });

        // Atomically update wallet and totalLevelIncomeEarned
        await User.findByIdAndUpdate(parentId, {
          $inc: {
            walletBalance: incomeAmount,
            totalLevelIncomeEarned: incomeAmount,
          },
        });

        console.log(`[referralService] Level ${level}: Credited ${incomeAmount} to user ${parentId}`);
      } else {
        console.log(`[referralService] Level ${level}: Skipped suspended user ${parentId}`);
      }

      // Move one level up
      parentId = parent.referredBy;
    }
  } catch (error) {
    console.error('[referralService] Error:', error.message);
    throw error; // re-throw so caller can handle/log
  }
};

module.exports = { distributeReferralIncome, LEVEL_RATES };
