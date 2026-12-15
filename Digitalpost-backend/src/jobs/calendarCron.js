
const cron = require('node-cron');
const { syncCalendar } = require('../services/calendarSyncService');
const {
  sendTomorrowFestivalNotifications,
  runDailyAutomatedNotifications,
} = require('../services/notificationService');

function startCalendarCron() {
  // Run automatically on the 1st day of every month at 3:00 AM
  cron.schedule(
    '0 3 1 * *',
    async () => {
      try {
        console.log('Starting monthly calendar synchronization...');

        const result = await syncCalendar();

        console.log('Calendar sync completed:', result);

        // Refresh template sort order dynamically on 1st of month
        try {
          const { refreshFestivalTemplateSortOrder } = require('../services/templateRotationService');
          await refreshFestivalTemplateSortOrder();
        } catch (sortErr) {
          console.error('Monthly sort order refresh error:', sortErr.message);
        }
      } catch (error) {
        console.error('Calendar sync failed:', error);
      }
    },
    {
      timezone: 'Asia/Kolkata',
    }
  );

  // Daily festival push notification at 3:15 PM IST
  cron.schedule(
    '15 15 * * *',
    async () => {
      try {
        console.log('[Cron] Running daily 3:15 PM IST festival notification check...');
        const result = await sendTomorrowFestivalNotifications();
        console.log('[Cron] Daily festival notification result:', result);
      } catch (error) {
        console.error('[Cron] Daily festival notification failed:', error);
      }
    },
    {
      timezone: 'Asia/Kolkata',
    }
  );

  // Daily automated notifications (Premium, Business Growth, Today's Festival Wishes) at 4:35 PM IST
  cron.schedule(
    '35 16 * * *',
    async () => {
      try {
        console.log('[Cron] Running daily 4:35 PM IST automated notifications...');
        const result = await runDailyAutomatedNotifications();
        console.log('[Cron] Daily automated notifications result:', JSON.stringify(result));
      } catch (error) {
        console.error('[Cron] Daily automated notifications failed:', error);
      }
    },
    {
      timezone: 'Asia/Kolkata',
    }
  );

  console.log('DigitalPost calendar auto-sync, 3:15 PM festival reminders, and 4:35 PM daily notifications scheduled.');
}

module.exports = startCalendarCron;
