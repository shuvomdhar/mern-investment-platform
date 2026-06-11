const ROIHistory = require('../models/ROIHistory');

/**
 * GET /api/roi/history
 * Returns paginated ROI history for the authenticated user.
 * Supports ?page=1&limit=20 query params.
 */
const getROIHistory = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [history, total] = await Promise.all([
      ROIHistory.find({ userId: req.user._id })
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .populate('investmentId', 'amount planName dailyROIPercent')
        .lean(),
      ROIHistory.countDocuments({ userId: req.user._id }),
    ]);

    res.status(200).json({
      success: true,
      count: history.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      history,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getROIHistory };
