const User = require('../models/User');
const ReferralIncome = require('../models/ReferralIncome');

/**
 * GET /api/referrals/direct
 * Returns the authenticated user's direct referrals (level 1).
 */
const getDirectReferrals = async (req, res, next) => {
  try {
    const referrals = await User.find({ referredBy: req.user._id })
      .select('fullName email mobile accountStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, count: referrals.length, referrals });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/referrals/tree
 * Returns the complete nested referral tree for the authenticated user.
 * Recursively builds the hierarchy up to 5 levels deep.
 */
const getReferralTree = async (req, res, next) => {
  try {
    const maxDepth = 5;

    /**
     * Recursive helper to build the referral tree.
     * @param {ObjectId} parentId - Parent user's ID
     * @param {number} depth - Current depth level
     * @returns {Array} Array of child nodes with their sub-tree
     */
    const buildTree = async (parentId, depth) => {
      if (depth >= maxDepth) return [];

      const children = await User.find({ referredBy: parentId })
        .select('fullName email referralCode accountStatus createdAt')
        .lean();

      const nodes = [];
      for (const child of children) {
        const subChildren = await buildTree(child._id, depth + 1);
        nodes.push({
          _id: child._id,
          fullName: child.fullName,
          email: child.email,
          referralCode: child.referralCode,
          accountStatus: child.accountStatus,
          joinedAt: child.createdAt,
          level: depth + 1,
          referrals: subChildren,
          totalDownline: subChildren.reduce((sum, c) => sum + 1 + (c.totalDownline || 0), 0),
        });
      }

      return nodes;
    };

    const tree = await buildTree(req.user._id, 0);
    const totalDownline = tree.reduce((sum, c) => sum + 1 + (c.totalDownline || 0), 0);

    res.status(200).json({
      success: true,
      directCount: tree.length,
      totalDownline,
      tree,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/referrals/income
 * Returns paginated referral income history for the authenticated user.
 * Supports ?page=1&limit=20 query params.
 */
const getReferralIncome = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [income, total] = await Promise.all([
      ReferralIncome.find({ receiverId: req.user._id })
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .populate('generatorId', 'fullName email')
        .populate('investmentId', 'amount planName')
        .lean(),
      ReferralIncome.countDocuments({ receiverId: req.user._id }),
    ]);

    res.status(200).json({
      success: true,
      count: income.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      income,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDirectReferrals, getReferralTree, getReferralIncome };
