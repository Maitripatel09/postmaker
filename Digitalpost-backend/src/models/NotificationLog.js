const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        'festival_tomorrow',
        'festival_today',
        'business_growth',
        'premium_daily',
        'subscription_expiry',
        'welcome',
        'promo_offer',
        'system_alert',
        'payment_success',
        'download_limit',
      ],
      index: true,
    },
    dateStr: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
    sentCount: {
      type: Number,
      default: 0,
    },
    failedCount: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

notificationLogSchema.index({ type: 1, dateStr: 1 }, { unique: true });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
