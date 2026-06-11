const User = require('../models/User');
const Investment = require('../models/Investment');
const ROIHistory = require('../models/ROIHistory');
const ReferralIncome = require('../models/ReferralIncome');

/**
 * GET /api/dashboard
 * Returns aggregated financial summary for the authenticated user.
 */
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Run all aggregation queries in parallel
    const [user, investmentStats, roiStats, recentROI, recentReferral] = await Promise.all([
      User.findById(userId).lean(),

      // Total investments summary
      Investment.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalInvested: { $sum: '$amount' },
            activeCount: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
            },
            completedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
          },
        },
      ]),

      // ROI earned last 30 days (for chart)
      ROIHistory.aggregate([
        { $match: { userId, status: 'credited' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            dailyROI: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),

      // Recent 5 ROI records
      ROIHistory.find({ userId, status: 'credited' })
        .sort({ date: -1 })
        .limit(5)
        .populate('investmentId', 'planName amount')
        .lean(),

      // Recent 5 referral income records
      ReferralIncome.find({ receiverId: userId })
        .sort({ date: -1 })
        .limit(5)
        .populate('generatorId', 'fullName email')
        .lean(),
    ]);

    const invStats = investmentStats[0] || { totalInvested: 0, activeCount: 0, completedCount: 0 };

    // Calculate today's expected ROI from active investments
    const activeInvestments = await Investment.find({ userId, status: 'active' }).lean();
    const todayROI = activeInvestments.reduce((sum, inv) => {
      return sum + (inv.amount * inv.dailyROIPercent) / 100;
    }, 0);

    res.status(200).json({
      success: true,
      dashboard: {
        walletBalance: user.walletBalance,
        totalROIEarned: user.totalROIEarned,
        totalLevelIncomeEarned: user.totalLevelIncomeEarned,
        totalInvested: invStats.totalInvested,
        activeInvestments: invStats.activeCount,
        completedInvestments: invStats.completedCount,
        todayExpectedROI: parseFloat(todayROI.toFixed(2)),
        referralCode: user.referralCode,
      },
      roiChart: roiStats,
      recentROI,
      recentReferralIncome: recentReferral,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
