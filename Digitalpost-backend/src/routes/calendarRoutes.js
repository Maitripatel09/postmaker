
const express = require('express');
const router = express.Router();

const {
  getUpcomingEvents,
  getTodayEvents,
  getEventsByYear,
  getDashboard,
  searchEvents,
  syncEvents,
  sendTestNotification,
} = require('../controllers/calendarController');

router.get('/upcoming', getUpcomingEvents);
router.get('/today', getTodayEvents);
router.get('/dashboard', getDashboard);
router.get('/year/:year', getEventsByYear);
router.get('/search', searchEvents);

// Development testing only.
// Protect this route with admin authentication before production.
router.post('/sync', syncEvents);
router.post('/test-notification', sendTestNotification);

module.exports = router;
