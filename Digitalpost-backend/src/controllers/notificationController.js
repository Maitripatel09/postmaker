const {
  getFirebaseStatus,
  runDailyAutomatedNotifications,
  sendTestFestivalNotification,
  sendNotificationToUser,
  sendWelcomeNotification,
  sendSubscriptionExpiryNotifications,
  sendPromoOfferNotification,
  sendSystemAlertNotification,
  sendPaymentSuccessNotification,
  sendDownloadLimitNotification,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../services/notificationService');

exports.getStatus = async (req, res) => {
  try {
    const status = await getFirebaseStatus();
    return res.json({ success: true, ...status });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.triggerDailyNotifications = async (req, res) => {
  try {
    const force = req.query.force === 'true' || req.body?.force === true;
    const result = await runDailyAutomatedNotifications({ force });
    return res.json({ success: true, force, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.triggerTestPush = async (req, res) => {
  try {
    const eventName = req.body?.eventName || 'DigitalContent Test Alert';
    const result = await sendTestFestivalNotification(eventName);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Pull-based: Get notifications for the authenticated user.
 */
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.query.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = parseInt(req.query.skip, 10) || 0;
    const unreadOnly = req.query.unreadOnly === 'true';

    const result = await getUserNotifications(userId, { limit, skip, unreadOnly });
    return res.json({ success: true, ...result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Pull-based: Mark a notification as read.
 */
exports.markNotificationRead = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.query.userId;
    const { notificationId } = req.params;

    if (!userId || !notificationId) {
      return res.status(400).json({ success: false, message: 'User ID and notification ID are required' });
    }

    const marked = await markNotificationRead(notificationId, userId);
    return res.json({ success: true, marked });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Pull-based: Mark all notifications as read for the user.
 */
exports.markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.query.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const count = await markAllNotificationsRead(userId);
    return res.json({ success: true, markedCount: count });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send a notification to a specific user by ID.
 */
exports.sendToUser = async (req, res) => {
  try {
    const { userId, title, body, type = 'system_alert', data } = req.body;
    if (!userId || !title || !body) {
      return res.status(400).json({ success: false, message: 'userId, title, and body are required' });
    }

    const result = await sendNotificationToUser(userId, title, body, data || {}, type);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send welcome notification to a user.
 */
exports.sendWelcome = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await sendWelcomeNotification(userId);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send subscription expiry notifications (cron-friendly manual trigger).
 */
exports.sendSubscriptionExpiry = async (req, res) => {
  try {
    const force = req.query.force === 'true' || req.body?.force === true;
    const result = await sendSubscriptionExpiryNotifications({ force });
    return res.json({ success: true, force, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send a promo offer to a user.
 */
exports.sendPromo = async (req, res) => {
  try {
    const { userId, messageIndex } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await sendPromoOfferNotification(userId, messageIndex);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send a system alert to a user.
 */
exports.sendSystemAlert = async (req, res) => {
  try {
    const { userId, messageIndex } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await sendSystemAlertNotification(userId, messageIndex);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send payment success to a user.
 */
exports.sendPaymentSuccess = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await sendPaymentSuccessNotification(userId);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Push-based: Send download limit notification to a user.
 */
exports.sendDownloadLimit = async (req, res) => {
  try {
    const { userId, isLimitReached } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await sendDownloadLimitNotification(userId, isLimitReached);
    return res.json({ success: true, result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Returns available notification types.
 */
exports.getNotificationTypes = async (req, res) => {
  try {
    const types = [
      { key: 'festival_tomorrow', label: 'Tomorrow\'s Festival Reminder' },
      { key: 'festival_today', label: 'Today\'s Festival Wish' },
      { key: 'business_growth', label: 'Business Growth Tip' },
      { key: 'premium_daily', label: 'Premium Daily' },
      { key: 'subscription_expiry', label: 'Subscription Expiry Reminder' },
      { key: 'welcome', label: 'Welcome Message' },
      { key: 'promo_offer', label: 'Promo Offer' },
      { key: 'system_alert', label: 'System Alert' },
      { key: 'payment_success', label: 'Payment Success' },
      { key: 'download_limit', label: 'Download Limit' },
    ];
    return res.json({ success: true, types });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
