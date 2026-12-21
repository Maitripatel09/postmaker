const Business = require('../models/Business');

module.exports = async function requireBusiness(req, res, next) {
  try {
    const userId = req.user && (req.user.id || req.user._id);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const hasBusiness = await Business.exists({ userId });
    if (!hasBusiness) {
      return res.status(403).json({
        success: false,
        code: 'BUSINESS_REQUIRED',
        message: 'Create your Business Account to use templates.',
      });
    }

    return next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to verify business account',
    });
  }
};
