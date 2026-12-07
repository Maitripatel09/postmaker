const CalendarEvent = require('../models/CalendarEvent');
const Template = require('../models/Template');
const { normalizeFestivalKey } = require('./festivalTemplateConfig');
const {
  isExcludedCalendarEventName,
  loadSourceCalendarEvents,
} = require('./calendarVisibility');

/**
 * Gets current date formatted as YYYY-MM-DD in India Standard Time (Asia/Kolkata).
 */
function getTodayDateStringIST() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // Outputs YYYY-MM-DD
}

/**
 * Calculates days difference between two YYYY-MM-DD strings.
 */
function getDaysDifference(targetDateStr, baseDateStr) {
  const target = new Date(`${targetDateStr}T00:00:00+05:30`);
  const base = new Date(`${baseDateStr}T00:00:00+05:30`);
  const diffMs = target.getTime() - base.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Retrieves templates for a specific date (defaults to today IST).
 * 1. Finds calendar events on that date.
 * 2. Matches festival keys & tags against MongoDB templates.
 * 3. Returns up to 10 matching templates.
 */
async function getTemplatesForDate(customDate = null, language = null) {
  const dateString = customDate || getTodayDateStringIST();

  // Use the 2026-2030 source calendar directly so templates match the exact date.
  const yearMatch = /^(\d{4})-/.exec(dateString);
  const year = yearMatch ? Number(yearMatch[1]) : null;
  const events = year >= 2026 && year <= 2030
    ? loadSourceCalendarEvents(year).filter(ev => ev.date === dateString)
    : await CalendarEvent.find({
        date: dateString,
        active: true,
      }).lean();

  const visibleEvents = (events || []).filter(
    ev => !isExcludedCalendarEventName(ev.name),
  );

  if (visibleEvents.length === 0) {
    return {
      success: true,
      date: dateString,
      events: [],
      templates: [],
    };
  }

  const festivalKeys = Array.from(
    new Set(visibleEvents
      .map(ev => normalizeFestivalKey(ev.name))
      .filter(Boolean))
  );

  // Query templates matching festivalKey, tags, or title
  const query = {
    isActive: true,
    $or: [
      { festivalKey: { $in: festivalKeys } },
      { tags: { $in: festivalKeys } },
      ...festivalKeys.map(k => ({ title: new RegExp(k, 'i') })),
    ],
  };

  if (language && language !== 'all') {
    query.language = { $in: [language, 'all'] };
  }

  const templates = await Template.find(query)
    .sort({ sortOrder: 1, createdAt: -1 })
    .limit(10)
    .lean();

  return {
    success: true,
    date: dateString,
    events: visibleEvents,
    templates,
  };
}

/**
 * Retrieves upcoming festivals within the specified number of days (default 30).
 * Groups by festival & date, calculates daysUntil, and fetches matching templates.
 */
async function getUpcomingFestivalTemplates(daysAhead = 30, language = null) {
  const todayStr = getTodayDateStringIST();
  const maxDate = new Date(`${todayStr}T00:00:00+05:30`);
  maxDate.setDate(maxDate.getDate() + Number(daysAhead));
  const maxDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const maxDateStr = maxDateFormatter.format(maxDate);

  // Source JSON is authoritative for 2026-2030.
  let upcomingEvents = [];
  for (let year = Number(todayStr.slice(0, 4)); year <= 2030; year++) {
    if (year < 2026) continue;
    upcomingEvents.push(
      ...loadSourceCalendarEvents(year).filter(
        ev => ev.date >= todayStr && ev.date <= maxDateStr,
      ),
    );
  }

  if (upcomingEvents.length === 0) {
    upcomingEvents = await CalendarEvent.find({
      date: { $gte: todayStr, $lte: maxDateStr },
      active: true,
    })
      .sort({ date: 1 })
      .lean();
  }

  if (!upcomingEvents || upcomingEvents.length === 0) {
    return {
      success: true,
      festivals: [],
    };
  }

  // Deduplicate and group by festivalKey + date
  const groupsMap = new Map();

  for (const ev of upcomingEvents) {
    if (isExcludedCalendarEventName(ev.name)) {
      continue;
    }
    const fKey = normalizeFestivalKey(ev.name);
    const groupKey = `${fKey}_${ev.date}`;

    if (!groupsMap.has(groupKey)) {
      const daysUntil = getDaysDifference(ev.date, todayStr);
      groupsMap.set(groupKey, {
        festivalKey: fKey,
        festival: ev.name.replace(/\*.*$/, '').trim(),
        date: ev.date,
        daysUntil,
        category: ev.category || 'Festival',
        events: [ev],
      });
    } else {
      groupsMap.get(groupKey).events.push(ev);
    }
  }

  const groups = Array.from(groupsMap.values());
  groups.sort((a, b) => a.daysUntil - b.daysUntil);

  // Fetch templates for all discovered festivalKeys
  const allKeys = Array.from(new Set(groups.map(g => g.festivalKey)));
  const templateQuery = {
    isActive: true,
    $or: [
      { festivalKey: { $in: allKeys } },
      { tags: { $in: allKeys } },
    ],
  };

  if (language && language !== 'all') {
    templateQuery.language = { $in: [language, 'all'] };
  }

  const allTemplates = await Template.find(templateQuery)
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();

  // Attach templates to respective festival groups
  for (const g of groups) {
    g.templates = allTemplates
      .filter(
        t =>
          t.festivalKey === g.festivalKey ||
          (t.tags && t.tags.includes(g.festivalKey)) ||
          t.title.toLowerCase().includes(g.festival.toLowerCase())
      )
      .slice(0, 10);
  }

  return {
    success: true,
    festivals: groups,
  };
}

/**
 * Dynamically refreshes sortOrder on festival templates based on upcoming calendar events.
 * Upcoming festivals get smaller sortOrder numbers (higher priority).
 */
async function refreshFestivalTemplateSortOrder() {
  const todayStr = getTodayDateStringIST();

  // Find the next upcoming occurrence for all events from today onwards
  const events = await CalendarEvent.find({
    date: { $gte: todayStr },
    active: true,
  })
    .sort({ date: 1 })
    .lean();

  const nextOccurrenceMap = new Map();
  for (const ev of events) {
    if (isExcludedCalendarEventName(ev.name)) {
      continue;
    }
    const key = normalizeFestivalKey(ev.name);
    if (!nextOccurrenceMap.has(key)) {
      const days = getDaysDifference(ev.date, todayStr);
      nextOccurrenceMap.set(key, days);
    }
  }

  // Update templates
  const bulkUpdates = [];
  for (const [key, days] of nextOccurrenceMap.entries()) {
    bulkUpdates.push({
      updateMany: {
        filter: { festivalKey: key },
        update: { $set: { sortOrder: days } },
      },
    });
  }

  if (bulkUpdates.length > 0) {
    const res = await Template.bulkWrite(bulkUpdates, { ordered: false });
    console.log(`[RotationService] Refreshed dynamic sort order for ${bulkUpdates.length} festivals.`);
    return res;
  }

  return null;
}

module.exports = {
  getTodayDateStringIST,
  getTemplatesForDate,
  getUpcomingFestivalTemplates,
  refreshFestivalTemplateSortOrder,
};
