const fs = require('fs');
const path = require('path');

function isExcludedCalendarEventName(name) {
  const lower = String(name || '').trim().toLowerCase();
  if (!lower) {
    return false;
  }

  const majorPurnimaFestival =
    lower.includes('guru purnima') ||
    lower.includes('buddha purnima');

  return (
    /(?:ekadashi|ekadasi|akadasi|aekadashi)/i.test(lower) ||
    /(?:pradosh|prados|pradoshvrat|pradosvrat)/i.test(lower) ||
    /(?:maha\s*)?shiv(?:a)?r(?:a)?tri/i.test(lower) ||
    (
      !majorPurnimaFestival &&
      /(?:^|\s)(?:amavasya|amabashya|purnima|poornima)(?:\s|$)/i.test(lower)
    )
  );
}

function getExcludedCalendarEventFilter() {
  return {
    name: {
      $not: /(?:ekadashi|ekadasi|akadasi|aekadashi|pradosh|prados|pradoshvrat|pradosvrat|(?:maha\s*)?shiv(?:a)?r(?:a)?tri|(?=.*(?:amavasya|amabashya|purnima|poornima))(?!.*(?:guru|buddha)\s+purnima))/i,
    },
  };
}

function getExcludedCalendarEventRegex() {
  return /(?:ekadashi|ekadasi|akadasi|aekadashi|pradosh|prados|pradoshvrat|pradosvrat|(?:maha\s*)?shiv(?:a)?r(?:a)?tri|(?=.*(?:amavasya|amabashya|purnima|poornima))(?!.*(?:guru|buddha)\s+purnima))/i;
}

function makeSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function sourceCategory(type, name) {
  const value = String(type || '').toLowerCase();
  if (value.includes('government') || value.includes('public holiday')) {
    return 'Government Holiday';
  }
  if (value.includes('international') || String(name).toLowerCase().startsWith('world ')) {
    return 'International Day';
  }
  if (value.includes('national') || String(name).toLowerCase().startsWith('national ')) {
    return 'National Day';
  }
  if (value.includes('relig') || value.includes('festival')) {
    return 'Festival';
  }
  return 'Other';
}

function loadSourceCalendarEvents(year) {
  const filePath = path.join(__dirname, '../data/calendar', `${year}.json`);
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const json = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const yearData = json[String(year)];
  if (!yearData || typeof yearData !== 'object') {
    return [];
  }

  const events = [];
  for (const dates of Object.values(yearData)) {
    for (const [dateLabel, data] of Object.entries(dates || {})) {
      const match = String(dateLabel).match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);
      if (!match) continue;

      const monthIndex = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ].indexOf(match[1]);
      if (monthIndex < 0) continue;

      const date = `${match[3]}-${String(monthIndex + 1).padStart(2, '0')}-${String(match[2]).padStart(2, '0')}`;
      for (const item of Array.isArray(data) ? data : [data]) {
        const name = String(item?.event || '').trim();
        if (!name || isExcludedCalendarEventName(name)) continue;

        events.push({
          eventKey: `${date}-${makeSlug(name)}`,
          name,
          hindiName: '',
          gujaratiName: '',
          date,
          year,
          category: sourceCategory(item?.type, name),
          states: ['All India'],
          active: true,
        });
      }
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

module.exports = {
  isExcludedCalendarEventName,
  getExcludedCalendarEventFilter,
  getExcludedCalendarEventRegex,
  loadSourceCalendarEvents,
};
