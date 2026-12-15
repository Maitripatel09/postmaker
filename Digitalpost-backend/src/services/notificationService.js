const path = require('path');
const fs = require('fs');
const { User } = require('../models/User');
const CalendarEvent = require('../models/CalendarEvent');
const NotificationLog = require('../models/NotificationLog');
const NotificationMessage = require('../models/NotificationMessage');

let firebaseApp = null;
let isFirebaseInitialized = false;
let firebaseCredentialsSource = null;

const PREMIUM_MESSAGES = [
  {
    title: 'Unlock Your Premium Benefits!',
    body: 'Enjoy exclusive Premium features and make your content creation more powerful with DigitalContent.',
  },
  {
    title: 'Explore Your Premium Features!',
    body: 'Your Premium membership gives you access to special features. Start creating amazing designs today!',
  },
  {
    title: 'Your Premium Benefits',
    body: 'Make the most of your Premium subscription and explore all available benefits in DigitalContent.',
  },
];

const BUSINESS_GROWTH_MESSAGES = [
  {
    title: 'Grow Your Business!',
    body: 'Promote your business with attractive social media posts. Explore ready-made templates in DigitalContent.',
  },
  {
    title: 'Daily Marketing Tip',
    body: 'Consistent branding helps your business grow. Create professional marketing posts with DigitalContent.',
  },
  {
    title: 'Promote Your Business Today!',
    body: 'Make your brand stand out! Use DigitalContent templates to create attractive promotional content.',
  },
  {
    title: 'Create. Share. Grow.',
    body: 'Create eye-catching business posts and reach more customers with DigitalContent.',
  },
  {
    title: 'Your Business Deserves More!',
    body: 'Try creative marketing ideas and professional templates to promote your products and services.',
  },
];

const WELCOME_MESSAGE = {
  title: 'Welcome to DigitalContent! 🎉',
  body: "You're all set. Start creating beautiful festival posts and grow your business today.",
};

const SUBSCRIPTION_EXPIRY_MESSAGES = [
  {
    title: '⚠️ Your Subscription Expires Soon',
    body: 'Your Premium plan is expiring. Renew now to keep enjoying exclusive features and unlimited downloads.',
  },
  {
    title: 'Subscription Expired',
    body: 'Your Premium subscription has expired. Reactivate to restore Premium benefits and template access.',
  },
];

const PROMO_OFFER_MESSAGES = [
  {
    title: 'Special Offer Just for You!',
    body: 'Get a limited-time discount on your Premium upgrade. Upgrade now and unlock all templates.',
  },
  {
    title: 'New Templates Added!',
    body: 'Fresh festival templates are live. Create stunning posts for upcoming celebrations.',
  },
];

const SYSTEM_ALERT_MESSAGES = [
  {
    title: 'App Update Available',
    body: 'A new version of DigitalContent is ready. Update now for the latest features and improvements.',
  },
  {
    title: 'Maintenance Scheduled',
    body: 'We will be performing maintenance soon. Some features may be temporarily unavailable.',
  },
];

const PAYMENT_SUCCESS_MESSAGE = {
  title: '✅ Payment Successful',
  body: 'Your payment was processed successfully. Your Premium benefits are now active.',
};

const DOWNLOAD_LIMIT_MESSAGES = [
  {
    title: 'Download Limit Reached',
    body: 'You have reached your monthly download limit. Upgrade to Premium for unlimited downloads.',
  },
  {
    title: 'Downloads Running Low',
    body: 'You are close to your monthly download limit. Consider upgrading to Premium.',
  },
];

const FESTIVAL_WISH_TEMPLATES = [
  {
    keywords: ['uttarayan', 'makar sankranti', 'sankranti'],
    title: '🪁 Happy Uttarayan',
    body: 'May your life soar high like a kite and be filled with happiness, success, and endless joy. Happy Makar Sankranti!',
  },
  {
    keywords: ['republic day'],
    title: '🇮🇳 Happy Republic Day!',
    body: 'Celebrating the spirit of unity, freedom, and pride. Share patriotic greetings with your customers on DigitalContent!',
  },
  {
    keywords: ['independence day'],
    title: '🇮🇳 Happy Independence Day!',
    body: 'Wishing you a proud and joyful Independence Day! Create and share tricolor business wishes with DigitalContent.',
  },
  {
    keywords: ['holi', 'dhuleti'],
    title: '🎨 Happy Holi!',
    body: 'May your life be painted with colors of joy, prosperity, and success. Share vibrant Holi wishes with DigitalContent!',
  },
  {
    keywords: ['diwali', 'deepavali'],
    title: '🪔 Happy Diwali!',
    body: 'May the festival of lights bring endless prosperity, happiness, and success to you and your business!',
  },
  {
    keywords: ['navratri'],
    title: '🙏 Happy Navratri!',
    body: 'Wishing you nine nights of devotion, energy, and joy. Celebrate Navratri with custom festive posts in DigitalContent!',
  },
  {
    keywords: ['janmashtami'],
    title: '🦚 Happy Janmashtami!',
    body: 'May Lord Krishna bless you with peace, happiness, and prosperity. Share Janmashtami greetings with DigitalContent!',
  },
  {
    keywords: ['ganesh chaturthi'],
    title: '🐘 Happy Ganesh Chaturthi!',
    body: 'May Lord Ganesha remove all obstacles and bring wisdom and success to your business!',
  },
  {
    keywords: ['gandhi jayanti'],
    title: '🕊️ Gandhi Jayanti Wishes',
    body: 'Remembering the Father of the Nation on Gandhi Jayanti. Share inspiring quotes and wishes with DigitalContent.',
  },
];

function getKolkataDateInfo(offsetDays = 0) {
  const now = new Date();
  const kolkataOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const target = new Date(now.getTime() + kolkataOffsetMs + offsetDays * 24 * 60 * 60 * 1000);
  const dateStr = target.toISOString().split('T')[0];
  const startOfYear = new Date(Date.UTC(target.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((target - startOfYear) / (24 * 60 * 60 * 1000));
  return { dateStr, dayOfYear };
}

function getFestivalWishMessage(event) {
  const name = event.name || 'Special Day';
  const lowerName = name.toLowerCase();
  const matched = FESTIVAL_WISH_TEMPLATES.find((item) =>
    item.keywords.some((kw) => lowerName.includes(kw))
  );
  if (matched) {
    return { title: matched.title, body: matched.body };
  }
  return {
    title: `🎉 Happy ${name}!`,
    body: `Wishing you a joyful ${name}! Celebrate with custom-branded posts and greetings in DigitalContent.`,
  };
}

function findServiceAccount() {
  const serviceAccountPaths = [
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    path.join(__dirname, '../config/digital-content-57da3-firebase-adminsdk-fbsvc-ae516a60c6.json'),
    path.join(__dirname, '../../firebase-service-account.json'),
    path.join(__dirname, '../../src/config/firebase-service-account.json'),
    path.join(__dirname, '../../../firebase-service-account.json'),
    path.join(process.cwd(), 'firebase-service-account.json'),
  ].filter(Boolean);

  for (const p of serviceAccountPaths) {
    if (fs.existsSync(p)) {
      try {
        const parsed = require(p);
        return { serviceAccount: parsed, sourcePath: p };
      } catch (e) {
        console.warn(`[NotificationService] Error parsing service account at ${p}:`, e.message);
      }
    }
  }
  return { serviceAccount: null, sourcePath: null };
}

function initFirebase() {
  if (isFirebaseInitialized && firebaseApp) return firebaseApp;

  try {
    const admin = require('firebase-admin/app');

    if (admin.getApps().length > 0) {
      firebaseApp = admin.getApp();
      isFirebaseInitialized = true;
      return firebaseApp;
    }

    const { serviceAccount, sourcePath } = findServiceAccount();

    if (serviceAccount) {
      firebaseApp = admin.initializeApp({
        credential: admin.cert(serviceAccount),
        projectId: serviceAccount.project_id || process.env.FIREBASE_PROJECT_ID || 'iniq-digital-content',
      });
      firebaseCredentialsSource = sourcePath;
      isFirebaseInitialized = true;
      console.log(`[NotificationService] Firebase Admin initialized with service account: ${sourcePath}`);
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
      firebaseApp = admin.initializeApp({
        credential: admin.applicationDefault(),
        projectId: process.env.FIREBASE_PROJECT_ID || 'iniq-digital-content',
      });
      firebaseCredentialsSource = process.env.GOOGLE_APPLICATION_CREDENTIALS;
      isFirebaseInitialized = true;
      console.log('[NotificationService] Firebase Admin initialized with GOOGLE_APPLICATION_CREDENTIALS.');
    } else {
      console.warn(
        '[NotificationService] Firebase service account JSON is missing! Place firebase-service-account.json in Digitalpost-backend/ to enable real FCM push delivery.'
      );
      firebaseApp = null;
      isFirebaseInitialized = false;
      firebaseCredentialsSource = null;
    }
  } catch (error) {
    console.warn('[NotificationService] Firebase Admin initialization failed:', error.message);
    firebaseApp = null;
    isFirebaseInitialized = false;
    firebaseCredentialsSource = null;
  }

  return firebaseApp;
}

function isValidRealFcmToken(token) {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || ['null', 'undefined'].includes(trimmed)) return false;
  if (trimmed.startsWith('fcm_dev_') || trimmed.startsWith('fcm_fallback_')) return false;
  return trimmed.length > 20;
}

async function getValidTokensFromQuery(query) {
  const users = await User.find({
    fcmToken: { $exists: true, $ne: null, $nin: ['', 'null', 'undefined'] },
    ...query,
  }).select('_id fcmToken');

  const fakeTokens = [];
  const validTokens = [];

  for (const u of users) {
    if (isValidRealFcmToken(u.fcmToken)) {
      validTokens.push(u.fcmToken);
    } else if (u.fcmToken) {
      fakeTokens.push(u.fcmToken);
    }
  }

  if (fakeTokens.length > 0) {
    await User.updateMany(
      { fcmToken: { $in: fakeTokens } },
      { $set: { fcmToken: null } }
    );
    console.log(`[NotificationService] Cleared ${fakeTokens.length} non-FCM/dev placeholder token(s).`);
  }

  return [...new Set(validTokens)];
}

/**
 * Sends push notification to a specific token
 */
async function sendNotificationToToken(token, title, body, data = {}) {
  const app = initFirebase();
  if (!app || !isValidRealFcmToken(token)) {
    console.log(`[NotificationService] Cannot send (FCM configured: ${Boolean(app)}, valid token: ${isValidRealFcmToken(token)}): "${title}"`);
    return { success: false, simulated: true };
  }

  try {
    const { getMessaging } = require('firebase-admin/messaging');
    const response = await getMessaging(app).send({
      token,
      notification: { title, body },
      data: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, String(v)])
      ),
      android: {
        priority: 'high',
        notification: {
          channelId: 'festivals_channel',
          sound: 'default',
        },
      },
    });
    return { success: true, messageId: response };
  } catch (error) {
    console.error(`[NotificationService] Error sending to token ${token?.slice(0, 10)}...:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Shared multicast sender with invalid token cleanup
 */
async function sendMulticastNotification(tokens, title, body, data = {}, channelId = 'festivals_channel') {
  if (!tokens || tokens.length === 0) {
    return { successCount: 0, failCount: 0, simulated: false };
  }

  const app = initFirebase();
  if (!app) {
    console.log(`[NotificationService] FCM not configured (missing firebase-service-account.json). Skipped real push to ${tokens.length} token(s): "${title}"`);
    return { successCount: 0, failCount: tokens.length, simulated: true, reason: 'Firebase service account missing' };
  }

  const { getMessaging } = require('firebase-admin/messaging');
  const messaging = getMessaging(app);

  let successCount = 0;
  let failCount = 0;
  const invalidTokens = [];
  const stringData = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, String(v)])
  );

  const batchSize = 500;
  for (let i = 0; i < tokens.length; i += batchSize) {
    const batchTokens = tokens.slice(i, i + batchSize);
    try {
      const batchResponse = await messaging.sendEachForMulticast({
        tokens: batchTokens,
        notification: { title, body },
        data: stringData,
        android: {
          priority: 'high',
          notification: {
            channelId,
            sound: 'default',
          },
        },
      });

      batchResponse.responses.forEach((resp, idx) => {
        if (resp.success) {
          successCount++;
        } else {
          failCount++;
          const errCode = resp.error?.code;
          console.warn(`[NotificationService] Token error (${errCode}):`, resp.error?.message);
          if (
            errCode === 'messaging/invalid-registration-token' ||
            errCode === 'messaging/registration-token-not-registered'
          ) {
            invalidTokens.push(batchTokens[idx]);
          }
        }
      });
    } catch (batchErr) {
      console.error('[NotificationService] Batch send error:', batchErr.message);
      failCount += batchTokens.length;
    }
  }

  if (invalidTokens.length > 0) {
    await User.updateMany(
      { fcmToken: { $in: invalidTokens } },
      { $set: { fcmToken: null } }
    );
    console.log(`[NotificationService] Cleaned up ${invalidTokens.length} invalid/expired FCM tokens.`);
  }

  return { successCount, failCount, simulated: false };
}

/**
 * Sends notification for tomorrow's festival to all registered users.
 */
async function sendTomorrowFestivalNotifications() {
  console.log("[NotificationService] Checking for tomorrow's festivals...");

  try {
    const { dateStr: tomorrowDateStr } = getKolkataDateInfo(1);
    const alreadySent = await NotificationLog.findOne({ type: 'festival_tomorrow', dateStr: tomorrowDateStr });
    if (alreadySent) {
      return { sent: 0, skipped: true, reason: 'Already sent today' };
    }

    const events = await CalendarEvent.find({
      date: tomorrowDateStr,
      active: true,
      name: {
        $not: /(?:ekadashi|ekadasi|akadasi|aekadashi|pradosh|prados|pradoshvrat|pradosvrat|(?:maha\s*)?shiv(?:a)?r(?:a)?tri)/i,
      },
    });
    if (!events || events.length === 0) {
      return { sent: 0, reason: 'No event tomorrow' };
    }

    const eventName = events[0].name;
    const title = `Tomorrow is ${eventName}! 🎉`;
    const body = `Create and share customized festival posts for ${eventName} today with your business branding.`;

    const tokens = await getValidTokensFromQuery({});
    if (tokens.length === 0) {
      return { sent: 0, reason: 'No valid FCM tokens registered' };
    }

    const { successCount, failCount, reason } = await sendMulticastNotification(tokens, title, body, {
      eventName,
      eventDate: tomorrowDateStr,
      screen: 'Dashboard',
    });

    if (successCount > 0) {
      await NotificationLog.create({
        type: 'festival_tomorrow',
        dateStr: tomorrowDateStr,
        title,
        body,
        sentCount: successCount,
        failedCount: failCount,
        metadata: { eventName },
      });
    }

    return { sent: successCount, failed: failCount, event: eventName, ...(reason ? { reason } : {}) };
  } catch (error) {
    console.error('[NotificationService] sendTomorrowFestivalNotifications error:', error);
    return { error: error.message };
  }
}

/**
 * 1. Premium Notifications: Send daily notifications only to active Premium users.
 */
async function sendDailyPremiumNotifications({ force = false } = {}) {
  const { dateStr, dayOfYear } = getKolkataDateInfo(0);
  if (!force) {
    const alreadySent = await NotificationLog.findOne({ type: 'premium_daily', dateStr });
    if (alreadySent) {
      return { sent: 0, skipped: true, reason: 'Already sent today' };
    }
  }

  const now = new Date();
  const tokens = await getValidTokensFromQuery({
    'subscription.isSubscribed': true,
    'subscription.status': 'active',
    $or: [
      { 'subscription.expiryDate': null },
      { 'subscription.expiryDate': { $gt: now } },
    ],
  });

  if (tokens.length === 0) {
    return { sent: 0, reason: 'No active premium user tokens' };
  }

  const message = PREMIUM_MESSAGES[dayOfYear % PREMIUM_MESSAGES.length];
  const { successCount, failCount, reason } = await sendMulticastNotification(tokens, message.title, message.body, {
    type: 'premium_daily',
    screen: 'Dashboard',
  });

  if (successCount > 0 && !force) {
    await NotificationLog.create({
      type: 'premium_daily',
      dateStr,
      title: message.title,
      body: message.body,
      sentCount: successCount,
      failedCount: failCount,
    });
  }

  return { sent: successCount, failed: failCount, title: message.title, ...(reason ? { reason } : {}) };
}

/**
 * 2. Business Growth & Marketing: Send daily tips/promotions to all users (Free + Premium).
 */
async function sendDailyBusinessGrowthNotifications({ force = false } = {}) {
  const { dateStr, dayOfYear } = getKolkataDateInfo(0);
  if (!force) {
    const alreadySent = await NotificationLog.findOne({ type: 'business_growth', dateStr });
    if (alreadySent) {
      return { sent: 0, skipped: true, reason: 'Already sent today' };
    }
  }

  const tokens = await getValidTokensFromQuery({});
  if (tokens.length === 0) {
    return { sent: 0, reason: 'No valid FCM tokens registered' };
  }

  const message = BUSINESS_GROWTH_MESSAGES[dayOfYear % BUSINESS_GROWTH_MESSAGES.length];
  const { successCount, failCount, reason } = await sendMulticastNotification(tokens, message.title, message.body, {
    type: 'business_growth',
    screen: 'Dashboard',
  });

  if (successCount > 0 && !force) {
    await NotificationLog.create({
      type: 'business_growth',
      dateStr,
      title: message.title,
      body: message.body,
      sentCount: successCount,
      failedCount: failCount,
    });
  }

  return { sent: successCount, failed: failCount, title: message.title, ...(reason ? { reason } : {}) };
}

/**
 * 3. Festival & Special Day Wishes: Send wishes on the respective festival/special day.
 */
async function sendTodayFestivalWishNotifications({ force = false } = {}) {
  const { dateStr } = getKolkataDateInfo(0);
  if (!force) {
    const alreadySent = await NotificationLog.findOne({ type: 'festival_today', dateStr });
    if (alreadySent) {
      return { sent: 0, skipped: true, reason: 'Already sent today' };
    }
  }

  const events = await CalendarEvent.find({
    date: dateStr,
    active: true,
    name: {
      $not: /(?:ekadashi|ekadasi|akadasi|aekadashi|pradosh|prados|pradoshvrat|pradosvrat|(?:maha\s*)?shiv(?:a)?r(?:a)?tri)/i,
    },
  });
  if (!events || events.length === 0) {
    return { sent: 0, reason: `No festival/special day on ${dateStr}` };
  }

  const primaryEvent = events[0];
  const { title, body } = getFestivalWishMessage(primaryEvent);

  const tokens = await getValidTokensFromQuery({});
  if (tokens.length === 0) {
    return { sent: 0, reason: 'No valid FCM tokens registered' };
  }

  const { successCount, failCount, reason } = await sendMulticastNotification(tokens, title, body, {
    type: 'festival_today',
    eventName: primaryEvent.name,
    eventDate: dateStr,
    screen: 'Dashboard',
  });

  if (successCount > 0 && !force) {
    await NotificationLog.create({
      type: 'festival_today',
      dateStr,
      title,
      body,
      sentCount: successCount,
      failedCount: failCount,
      metadata: { eventName: primaryEvent.name, category: primaryEvent.category },
    });
  }

  return { sent: successCount, failed: failCount, event: primaryEvent.name, title, ...(reason ? { reason } : {}) };
}

/**
 * Orchestrates all daily automated notifications.
 */
async function runDailyAutomatedNotifications(options = {}) {
  const [premium, businessGrowth, festivalWish] = await Promise.all([
    sendDailyPremiumNotifications(options).catch((err) => ({ error: err.message })),
    sendDailyBusinessGrowthNotifications(options).catch((err) => ({ error: err.message })),
    sendTodayFestivalWishNotifications(options).catch((err) => ({ error: err.message })),
  ]);

  return { premium, businessGrowth, festivalWish };
}

async function sendTestFestivalNotification(eventName = 'Test Festival', eventDate) {
  const tokens = await getValidTokensFromQuery({});
  if (tokens.length === 0) {
    return { sent: 0, reason: 'No valid FCM tokens registered' };
  }

  const title = `${eventName}! 🎉`;
  const body = `This is a test notification for ${eventName}.`;
  const { successCount, failCount, simulated, reason } = await sendMulticastNotification(tokens, title, body, {
    eventName,
    eventDate: eventDate || '',
    screen: 'Dashboard',
    test: 'true',
  });

  return {
    sent: successCount,
    failed: failCount,
    simulated,
    event: eventName,
    ...(reason ? { reason } : {}),
  };
}

/**
 * Sends a push notification + stores an in-app message for a specific user.
 */
async function sendNotificationToUser(userId, title, body, data = {}, type = 'system_alert') {
  const user = await User.findById(userId).select('_id fcmToken');
  if (!user) {
    return { success: false, reason: 'User not found' };
  }

  // Store in-app message (pull-based source of truth)
  await NotificationMessage.create({
    userId,
    type,
    title,
    body,
    data,
    read: false,
    fcmSent: false,
  });

  let pushResult = { success: false, simulated: true };
  if (user.fcmToken && isValidRealFcmToken(user.fcmToken)) {
    pushResult = await sendNotificationToToken(user.fcmToken, title, body, {
      ...data,
      type,
      screen: 'Dashboard',
    });
  }

  if (pushResult.success) {
    await NotificationMessage.updateOne(
      { userId, type, title, body, read: false },
      { $set: { fcmSent: true } }
    );
  }

  return {
    success: pushResult.success,
    simulated: pushResult.simulated === true || !pushResult.success,
    messageId: pushResult.messageId,
    reason: pushResult.reason,
  };
}

/**
 * Welcome notification for newly registered users.
 */
async function sendWelcomeNotification(userId) {
  return sendNotificationToUser(userId, WELCOME_MESSAGE.title, WELCOME_MESSAGE.body, {
    screen: 'Dashboard',
  }, 'welcome');
}

/**
 * Subscription expiry reminders for users whose plan expires soon or already expired.
 */
async function sendSubscriptionExpiryNotifications({ force = false } = {}) {
  const { dateStr } = getKolkataDateInfo(0);
  if (!force) {
    const alreadySent = await NotificationLog.findOne({ type: 'subscription_expiry', dateStr });
    if (alreadySent) {
      return { sent: 0, skipped: true, reason: 'Already sent today' };
    }
  }

  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const users = await User.find({
    'subscription.isSubscribed': true,
    'subscription.status': 'active',
    'subscription.expiryDate': { $exists: true, $ne: null },
    fcmToken: { $exists: true, $ne: null },
  }).select('_id fcmToken name subscription');

  let sent = 0;
  let failed = 0;

  for (const user of users) {
    const expiry = new Date(user.subscription.expiryDate);
    const isExpired = expiry <= now;
    const expiresSoon = expiry > now && expiry <= threeDaysFromNow;

    if (!isExpired && !expiresSoon) continue;

    const message = isExpired
      ? SUBSCRIPTION_EXPIRY_MESSAGES[1]
      : SUBSCRIPTION_EXPIRY_MESSAGES[0];

    const result = await sendNotificationToUser(
      user._id,
      message.title,
      message.body,
      { screen: 'Subscription', userName: user.name },
      'subscription_expiry'
    );

    if (result.success) sent++;
    else failed++;
  }

  if (sent > 0 && !force) {
    await NotificationLog.create({
      type: 'subscription_expiry',
      dateStr,
      title: 'Subscription Expiry Reminders',
      body: 'Sent subscription expiry notifications to users.',
      sentCount: sent,
      failedCount: failed,
    });
  }

  return { sent, failed };
}

/**
 * Promo offer notification to specific users or all users.
 */
async function sendPromoOfferNotification(userId, messageIndex = 0) {
  const message = PROMO_OFFER_MESSAGES[messageIndex % PROMO_OFFER_MESSAGES.length];
  return sendNotificationToUser(userId, message.title, message.body, {
    screen: 'Dashboard',
  }, 'promo_offer');
}

/**
 * System alert notification to specific users or all users.
 */
async function sendSystemAlertNotification(userId, messageIndex = 0) {
  const message = SYSTEM_ALERT_MESSAGES[messageIndex % SYSTEM_ALERT_MESSAGES.length];
  return sendNotificationToUser(userId, message.title, message.body, {
    screen: 'Dashboard',
  }, 'system_alert');
}

/**
 * Payment success notification.
 */
async function sendPaymentSuccessNotification(userId) {
  return sendNotificationToUser(
    userId,
    PAYMENT_SUCCESS_MESSAGE.title,
    PAYMENT_SUCCESS_MESSAGE.body,
    { screen: 'Subscription' },
    'payment_success'
  );
}

/**
 * Download limit notification.
 */
async function sendDownloadLimitNotification(userId, isLimitReached = true) {
  const message = isLimitReached
    ? DOWNLOAD_LIMIT_MESSAGES[0]
    : DOWNLOAD_LIMIT_MESSAGES[1];
  return sendNotificationToUser(userId, message.title, message.body, {
    screen: 'Dashboard',
  }, 'download_limit');
}

/**
 * Pull-based: Get notifications for a user (in-app message list).
 */
async function getUserNotifications(userId, { limit = 50, skip = 0, unreadOnly = false } = {}) {
  const query = { userId };
  if (unreadOnly) {
    query.read = false;
  }

  const notifications = await NotificationMessage.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const unreadCount = await NotificationMessage.countDocuments({ userId, read: false });

  return {
    notifications,
    unreadCount,
    total: notifications.length,
  };
}

/**
 * Mark a notification as read.
 */
async function markNotificationRead(notificationId, userId) {
  const notification = await NotificationMessage.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { read: true, readAt: new Date() } },
    { new: true }
  );
  return Boolean(notification);
}

/**
 * Mark all notifications as read for a user.
 */
async function markAllNotificationsRead(userId) {
  const result = await NotificationMessage.updateMany(
    { userId, read: false },
    { $set: { read: true, readAt: new Date() } }
  );
  return result.modifiedCount;
}

async function getFirebaseStatus() {
  const app = initFirebase();
  const validTokens = await getValidTokensFromQuery({});
  const recentLogs = await NotificationLog.find().sort({ createdAt: -1 }).limit(10).lean();

  return {
    firebaseConfigured: Boolean(app),
    credentialsSource: firebaseCredentialsSource,
    validFcmTokensCount: validTokens.length,
    recentLogs,
  };
}

module.exports = {
  initFirebase,
  getFirebaseStatus,
  sendNotificationToToken,
  sendNotificationToUser,
  sendTomorrowFestivalNotifications,
  sendDailyPremiumNotifications,
  sendDailyBusinessGrowthNotifications,
  sendTodayFestivalWishNotifications,
  sendWelcomeNotification,
  sendSubscriptionExpiryNotifications,
  sendPromoOfferNotification,
  sendSystemAlertNotification,
  sendPaymentSuccessNotification,
  sendDownloadLimitNotification,
  runDailyAutomatedNotifications,
  sendTestFestivalNotification,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
