const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

// Status & test
router.get('/status', notificationController.getStatus);
router.post('/test-daily', notificationController.triggerDailyNotifications);
router.post('/test-push', notificationController.triggerTestPush);

// Pull-based: get notifications for the authenticated user
router.get('/list', notificationController.getUserNotifications);
router.patch('/:notificationId/read', notificationController.markNotificationRead);
router.patch('/read-all', notificationController.markAllNotificationsRead);

// Push-based: send notifications to specific users
router.post('/send', notificationController.sendToUser);
router.post('/welcome', notificationController.sendWelcome);
router.post('/subscription-expiry', notificationController.sendSubscriptionExpiry);
router.post('/promo', notificationController.sendPromo);
router.post('/system-alert', notificationController.sendSystemAlert);
router.post('/payment-success', notificationController.sendPaymentSuccess);
router.post('/download-limit', notificationController.sendDownloadLimit);

// Metadata
router.get('/types', notificationController.getNotificationTypes);

module.exports = router;
