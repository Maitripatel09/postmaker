const CalendarEvent = require('../models/CalendarEvent');
const { syncCalendar } = require('../services/calendarSyncService');
const {
  getExcludedCalendarEventFilter,
  loadSourceCalendarEvents,
} = require('../services/calendarVisibility');

function visibleCalendarFilter(extraFilter = {}) {
  if (extraFilter.name) {
    return {
      ...extraFilter,
      $and: [
        { name: extraFilter.name },
        getExcludedCalendarEventFilter(),
      ],
    };
  }

  return {
    ...extraFilter,
    ...getExcludedCalendarEventFilter(),
  };
}
// Get today's date according to India timezone
function todayIndia() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  const day = parts.find((p) => p.type === 'day').value;

  return `${year}-${month}-${day}`;
}

// GET /api/calendar/upcoming
exports.getUpcomingEvents = async (req, res) => {
  try {
    const today = todayIndia();
    const state = req.query.state || 'Gujarat';
    const limit = Math.min(Number(req.query.limit) || 100, 1000);

    const sourceEvents = [2026, 2027, 2028, 2029, 2030]
      .flatMap(loadSourceCalendarEvents)
      .filter(event => event.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
      .slice(0, limit);

    if (sourceEvents.length > 0) {
      return res.status(200).json({
        success: true,
        today,
        state,
        count: sourceEvents.length,
        events: sourceEvents,
      });
    }

    const filter = visibleCalendarFilter({
      active: true,
      date: { $gte: today },
      states: { $in: ['All India', state] },
    });

    if (req.query.category) {
      filter.category = req.query.category;
    }

    const events = await CalendarEvent.find(filter)
      .sort({ date: 1, name: 1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      today,
      state,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Upcoming calendar error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch upcoming events',
      error: error.message,
    });
  }
};

// GET /api/calendar/today
exports.getTodayEvents = async (req, res) => {
  try {
    const today = todayIndia();
    const state = req.query.state || 'Gujarat';

    const sourceEvents = [2026, 2027, 2028, 2029, 2030]
      .flatMap(loadSourceCalendarEvents)
      .filter(event => event.date === today);

    if (sourceEvents.length > 0) {
      return res.status(200).json({
        success: true,
        today,
        state,
        count: sourceEvents.length,
        events: sourceEvents,
      });
    }

    const events = await CalendarEvent.find(visibleCalendarFilter({
      active: true,
      date: today,
      states: { $in: ['All India', state] },
    }))
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      today,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Today calendar error:', error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch today's events",
      error: error.message,
    });
  }
};

// GET /api/calendar/year/:year
exports.getEventsByYear = async (req, res) => {
  try {
    const year = Number(req.params.year);
    const state = req.query.state || 'Gujarat';

    if (!Number.isInteger(year) || year < 2020 || year > 2100) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid year',
      });
    }

    if (year >= 2026 && year <= 2030) {
      const events = loadSourceCalendarEvents(year);
      return res.status(200).json({
        success: true,
        year,
        state,
        count: events.length,
        events,
      });
    }

    const events = await CalendarEvent.find(visibleCalendarFilter({
      active: true,
      year,
      states: { $in: ['All India', state] },
    }))
      .sort({ date: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      year,
      state,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Year calendar error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch yearly events',
      error: error.message,
    });
  }
};

// GET /api/calendar/dashboard
// Returns today's events first, then upcoming festivals (for dashboard)
exports.getDashboard = async (req, res) => {
  try {
    const today = todayIndia();
    const state = req.query.state || 'Gujarat';
    const limit = Math.min(Number(req.query.limit) || 50, 500);

    const sourceEvents = [2026, 2027, 2028, 2029, 2030]
      .flatMap(loadSourceCalendarEvents);
    const todayEvents = sourceEvents
      .filter(event => event.date === today)
      .sort((a, b) => a.name.localeCompare(b.name));
    const upcomingEvents = sourceEvents
      .filter(event => event.date > today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
      .slice(0, limit);

    if (sourceEvents.length > 0) {
      return res.status(200).json({
        success: true,
        today,
        state,
        todayCount: todayEvents.length,
        todayEvents,
        upcomingCount: upcomingEvents.length,
        upcomingEvents,
      });
    }

    // Today's events (today's "post" / festivals)
    const dbTodayEvents = await CalendarEvent.find(visibleCalendarFilter({
      active: true,
      date: today,
      states: { $in: ['All India', state] },
    }))
      .sort({ name: 1 })
      .lean();

    // Upcoming festivals after today (for dashboard "relevant festivals" section)
    const dbUpcomingEvents = await CalendarEvent.find(visibleCalendarFilter({
      active: true,
      date: { $gt: today },
      states: { $in: ['All India', state] },
    }))
      .sort({ date: 1, name: 1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      today,
      state,
      todayCount: dbTodayEvents.length,
      todayEvents: dbTodayEvents,
      upcomingCount: dbUpcomingEvents.length,
      upcomingEvents: dbUpcomingEvents,
    });
  } catch (error) {
    console.error('Dashboard calendar error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch dashboard events',
      error: error.message,
    });
  }
};

// GET /api/calendar/search?q=Diwali
exports.searchEvents = async (req, res) => {
  try {
    const search = String(req.query.q || '').trim();
    const state = req.query.state || 'Gujarat';

    if (!search) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a search term',
      });
    }

    const events = await CalendarEvent.find(visibleCalendarFilter({
      active: true,
      states: { $in: ['All India', state] },
      name: { $regex: search, $options: 'i' },
    }))
      .sort({ date: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Calendar search error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to search events',
      error: error.message,
    });
  }
};

// POST /api/calendar/sync
exports.syncEvents = async (req, res) => {
  try {
    const result = await syncCalendar();

    return res.status(200).json({
      success: true,
      message: 'Calendar synchronization completed',
      result,
    });
  } catch (error) {
    console.error('Calendar sync error:', error);

    return res.status(500).json({
      success: false,
      message: 'Calendar synchronization failed',
      error: error.message,
    });
  }
};

exports.sendTestNotification = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
    });
  }

  try {
    const { sendTestFestivalNotification } = require('../services/notificationService');
    const eventName = String(req.body?.eventName || 'Test Festival').trim();
    const eventDate = String(req.body?.eventDate || '').trim();
    const result = await sendTestFestivalNotification(eventName, eventDate);

    return res.status(200).json({
      success: true,
      message: 'Test notification trigger completed',
      result,
    });
  } catch (error) {
    console.error('Test notification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to send test notification',
      error: error.message,
    });
  }
};