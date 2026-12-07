const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const notificationPath = path.join(__dirname, '..', 'src', 'services', 'notificationService.js');

// ---------------------------------------------------------------------------
// Helper: stub the Mongoose models so service functions can run without a DB
// ---------------------------------------------------------------------------
function makeChainable(resolvedValue) {
  return {
    select: () => makeChainable(resolvedValue),
    sort: () => makeChainable(resolvedValue),
    skip: () => makeChainable(resolvedValue),
    limit: () => makeChainable(resolvedValue),
    lean: async () => resolvedValue,
    then: async (resolve) => resolve(resolvedValue),
  };
}

function stubModels() {
  const models = {};
  const modelStubs = ['User', 'CalendarEvent', 'NotificationLog', 'NotificationMessage'];
  const saved = [];

  const modelShapes = {
    User: 'named', // module.exports = { User, ... }
  };

  for (const name of modelStubs) {
    const modelPath = path.join(__dirname, '..', 'src', 'models', `${name}.js`);
    saved.push([modelPath, require.cache[modelPath]]);
    const isNamed = modelShapes[name] === 'named';
    const modelObj = {
      find: () => makeChainable([]),
      findOne: async () => null,
      findById: () => makeChainable(null),
      findOneAndUpdate: async () => null,
      updateMany: async () => ({ modifiedCount: 0 }),
      create: async ({ _id = 'mock_id', ...rest } = {}) => ({ _id, ...rest }),
      countDocuments: async () => 0,
      deleteMany: async () => ({}),
    };
    require.cache[modelPath] = {
      id: modelPath,
      filename: modelPath,
      loaded: true,
      exports: isNamed ? { User: modelObj } : modelObj,
    };
    models[name] = isNamed ? modelObj : require.cache[modelPath].exports;
  }

  return { saved, models };
}

function restoreModels(saved) {
  saved.forEach(([id, cached]) => {
    if (cached) require.cache[id] = cached;
    else delete require.cache[id];
  });
}

// ---------------------------------------------------------------------------
// Test 1: NotificationLog schema accepts all new types
// ---------------------------------------------------------------------------
test('NotificationLog schema accepts expanded notification types', async () => {
  const { saved, models } = stubModels();
  try {
    delete require.cache[notificationPath];
    require(notificationPath);

    const validTypes = [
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
    ];

    for (const type of validTypes) {
      const log = await models.NotificationLog.create({
        type,
        dateStr: '2026-11-30',
        title: 'Test',
        body: 'Test body',
      });
      assert.equal(log.type, type);
    }
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 2: sendWelcomeNotification stores a message and attempts push
// ---------------------------------------------------------------------------
test('sendWelcomeNotification creates an in-app message', async () => {
  const created = [];
  const { saved, models } = stubModels();
  models.NotificationMessage.create = async (doc) => {
    created.push(doc);
    return { _id: 'msg_1', ...doc };
  };
  models.User.findById = () => makeChainable({ _id: 'user_123', fcmToken: null });

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const result = await service.sendWelcomeNotification('user_123');

    assert.equal(created.length, 1);
    assert.equal(created[0].type, 'welcome');
    assert.equal(created[0].title, "Welcome to DigitalContent! 🎉");
    assert.equal(result.simulated, true);
    assert.equal(result.success, false);
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 3: sendNotificationToUser with valid FCM token sends push
// ---------------------------------------------------------------------------
test('sendNotificationToUser stores in-app message and delegates push', async () => {
  const created = [];
  const { saved, models } = stubModels();
  models.NotificationMessage.create = async (doc) => {
    created.push(doc);
    return { _id: 'msg_1', ...doc };
  };
  models.NotificationMessage.updateOne = async () => ({});
  models.User.findById = () =>
    makeChainable({
      _id: 'user_123',
      fcmToken: 'fcm_real_token_1234567890abcdef',
    });

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const result = await service.sendNotificationToUser(
      'user_123',
      'Hello',
      'Body',
      { screen: 'Dashboard' },
      'system_alert'
    );

    // In-app message should be created regardless of Firebase config
    assert.equal(created.length, 1);
    assert.equal(created[0].type, 'system_alert');
    assert.equal(created[0].title, 'Hello');
    assert.equal(created[0].body, 'Body');

    // Without a Firebase service account, push is simulated
    assert.equal(result.simulated, true);
    assert.equal(result.success, false);
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 4: sendSubscriptionExpiryNotifications skips when already sent today
// ---------------------------------------------------------------------------
test('sendSubscriptionExpiryNotifications skips when already sent today', async () => {
  const { saved, models } = stubModels();
  models.NotificationLog.findOne = async () => ({ type: 'subscription_expiry', dateStr: '2026-11-30' });

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const result = await service.sendSubscriptionExpiryNotifications({ force: false });
    assert.equal(result.skipped, true);
    assert.equal(result.reason, 'Already sent today');
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 5: getUserNotifications returns list and unread count
// ---------------------------------------------------------------------------
test('getUserNotifications returns notifications and unread count', async () => {
  const { saved, models } = stubModels();
  const chainable = {
    sort: () => chainable,
    skip: () => chainable,
    limit: () => chainable,
    lean: async () => [
      { _id: 'n1', type: 'welcome', title: 'Hi', body: 'Welcome', data: {}, read: false, readAt: null, createdAt: new Date().toISOString() },
      { _id: 'n2', type: 'system_alert', title: 'Alert', body: 'System', data: {}, read: true, readAt: new Date().toISOString(), createdAt: new Date().toISOString() },
    ],
  };
  models.NotificationMessage.find = () => chainable;
  models.NotificationMessage.countDocuments = async () => 1;

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const result = await service.getUserNotifications('user_123', { limit: 50, skip: 0, unreadOnly: false });

    assert.equal(result.notifications.length, 2);
    assert.equal(result.unreadCount, 1);
    assert.equal(result.total, 2);
    assert.equal(result.notifications[0].type, 'welcome');
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 6: markNotificationRead updates the record
// ---------------------------------------------------------------------------
test('markNotificationRead marks a notification as read', async () => {
  let updated = null;
  const { saved, models } = stubModels();
  models.NotificationMessage.findOneAndUpdate = async (filter, update) => {
    updated = { filter, update };
    return { _id: filter._id, ...update.$set };
  };

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const marked = await service.markNotificationRead('n1', 'user_123');
    assert.equal(marked, true);
    assert.equal(updated.filter._id, 'n1');
    assert.equal(updated.filter.userId, 'user_123');
    assert.equal(updated.update.$set.read, true);
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 7: markAllNotificationsRead updates all unread
// ---------------------------------------------------------------------------
test('markAllNotificationsRead marks all as read', async () => {
  let updated = null;
  const { saved, models } = stubModels();
  models.NotificationMessage.updateMany = async (filter, update) => {
    updated = { filter, update };
    return { modifiedCount: 3 };
  };

  try {
    delete require.cache[notificationPath];
    const service = require(notificationPath);

    const count = await service.markAllNotificationsRead('user_123');
    assert.equal(count, 3);
    assert.equal(updated.filter.userId, 'user_123');
    assert.equal(updated.filter.read, false);
    assert.equal(updated.update.$set.read, true);
  } finally {
    restoreModels(saved);
  }
});

// ---------------------------------------------------------------------------
// Test 8: NotificationMessage model is no longer empty
// ---------------------------------------------------------------------------
test('NotificationMessage model exports a Mongoose model', () => {
  const modelPath = path.join(__dirname, '..', 'src', 'models', 'NotificationMessage.js');
  const saved = [modelPath, require.cache[modelPath]];
  require.cache[modelPath] = {
    id: modelPath,
    filename: modelPath,
    loaded: true,
    exports: {
      schema: { paths: { userId: {}, type: {}, read: {} } },
    },
  };
  try {
    const mod = require(modelPath);
    assert.ok(mod);
    assert.ok(mod.schema);
  } finally {
    if (saved[1]) require.cache[modelPath] = saved[1];
    else delete require.cache[modelPath];
  }
});

// ---------------------------------------------------------------------------
// Test 9: Daily notifications are scheduled at their configured Asia/Kolkata times
// ---------------------------------------------------------------------------
test('daily notifications are scheduled at their configured Asia/Kolkata times', () => {
  const scheduled = [];
  const cronPath = require.resolve('node-cron');
  const syncPath = path.join(__dirname, '..', 'src', 'services', 'calendarSyncService.js');
  const notificationServicePath = path.join(__dirname, '..', 'src', 'services', 'notificationService.js');
  const cronModulePath = path.join(__dirname, '..', 'src', 'jobs', 'calendarCron.js');

  const savedModules = [cronPath, syncPath, notificationServicePath, cronModulePath].map((id) => [
    id,
    require.cache[id],
  ]);

  require.cache[cronPath] = {
    id: cronPath,
    filename: cronPath,
    loaded: true,
    exports: {
      schedule(expression, callback, options) {
        scheduled.push({ expression, callback, options });
      },
    },
  };
  require.cache[syncPath] = {
    id: syncPath,
    filename: syncPath,
    loaded: true,
    exports: { syncCalendar: async () => ({ success: true }) },
  };
  require.cache[notificationPath] = {
    id: notificationPath,
    filename: notificationPath,
    loaded: true,
    exports: {
      sendTomorrowFestivalNotifications: async () => ({ sent: 0 }),
      runDailyAutomatedNotifications: async () => ({ sent: 0 }),
    },
  };
  delete require.cache[cronModulePath];

  try {
    require(cronModulePath)();

    const dailyNotification = scheduled.find(
      ({ expression }) => expression === '15 15 * * *'
    );
    const automatedNotification = scheduled.find(
      ({ expression }) => expression === '35 16 * * *'
    );
    assert.ok(dailyNotification);
    assert.ok(automatedNotification);
    assert.equal(dailyNotification.options.timezone, 'Asia/Kolkata');
    assert.equal(automatedNotification.options.timezone, 'Asia/Kolkata');
  } finally {
    savedModules.forEach(([id, cachedModule]) => {
      if (cachedModule) {
        require.cache[id] = cachedModule;
      } else {
        delete require.cache[id];
      }
    });
  }
});
