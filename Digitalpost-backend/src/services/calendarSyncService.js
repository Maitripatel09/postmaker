const fs = require('fs');
const path = require('path');
const CalendarEvent = require('../models/CalendarEvent');
const {
  isExcludedCalendarEventName,
  getExcludedCalendarEventRegex,
} = require('./calendarVisibility');

const DATA_FOLDER = path.join(__dirname, '../data/calendar');
const YEARS = [2026, 2027, 2028, 2029, 2030];

function makeSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getCategory(type, eventName) {
  const value = String(type || '').toLowerCase();
  const name = String(eventName || '').toLowerCase();

  if (value.includes('government') || value.includes('public holiday')) {
    return 'Government Holiday';
  }

  if (value.includes('relig')) {
    return 'Festival';
  }

  if (value.includes('festival')) {
    return 'Festival';
  }

  if (
    value.includes('international') ||
    name.includes('international') ||
    name.startsWith('world ')
  ) {
    return 'International Day';
  }

  if (value.includes('national') || name.startsWith('national ')) {
    return 'National Day';
  }

  if (
    value.includes('birth') ||
    value.includes('anniversary') ||
    name.includes('jayanti') ||
    name.includes('birthday')
  ) {
    return 'Birth Anniversary';
  }

  return 'Other';
}

function parseDate(dateLabel, expectedYear) {
  // Example: January 1, 2027, Friday
  const match = String(dateLabel).match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);

  if (!match) {
    throw new Error(`Invalid date format: ${dateLabel}`);
  }

  const monthName = match[1];
  const day = Number(match[2]);
  const year = Number(match[3]);

  if (year !== expectedYear) {
    throw new Error(
      `Year mismatch in date "${dateLabel}". Expected ${expectedYear}.`,
    );
  }

  const dateObject = new Date(`${monthName} ${day}, ${year} 00:00:00`);

  if (Number.isNaN(dateObject.getTime())) {
    throw new Error(`Unable to parse date: ${dateLabel}`);
  }

  const month = String(dateObject.getMonth() + 1).padStart(2, '0');
  const date = String(dateObject.getDate()).padStart(2, '0');

  return `${year}-${month}-${date}`;
}

function getYearData(jsonData, year) {
  // Supports the uploaded structure: { "2027": { ...months } }
  const yearData = jsonData[String(year)];

  if (!yearData || typeof yearData !== 'object') {
    throw new Error(`Year ${year} data not found inside JSON file.`);
  }

  return yearData;
}

function convertEvents(yearData, year) {
  const events = [];

  for (const dates of Object.values(yearData)) {
    if (!dates || typeof dates !== 'object') {
      continue;
    }

    for (const [dateLabel, eventData] of Object.entries(dates)) {
      const dateEvents = Array.isArray(eventData) ? eventData : [eventData];

      for (const dateEvent of dateEvents) {
        if (!dateEvent || typeof dateEvent !== 'object') {
          continue;
        }

        const eventName = String(dateEvent.event || '').trim();

        if (!eventName) {
          console.warn(`Skipping event without name: ${dateLabel}`);
          continue;
        }

        if (isExcludedCalendarEventName(eventName)) {
          continue;
        }

        const date = parseDate(dateLabel, year);
        const type = dateEvent.type || 'Other';
        const extras = dateEvent.extras || '';

        events.push({
          eventKey: `${date}-${makeSlug(eventName)}`,
          name: eventName,
          gujaratiName: '',
          hindiName: '',
          date,
          year,
          category: getCategory(type, eventName),
          religion: '',
          states: ['All India'],
          description: String(extras),
          source: 'User Calendar JSON',
          sourceUrl: '',
          attribution: 'User-provided calendar data',
          active: true,
        });
      }
    }
  }

  return events;
}

async function syncCalendar() {
  let totalImported = 0;
  let totalSkipped = 0;
  const yearResults = [];

  await CalendarEvent.updateMany(
    {
      active: true,
      name: getExcludedCalendarEventRegex(),
    },
    { $set: { active: false } },
  );

  for (const year of YEARS) {
    const filePath = path.join(DATA_FOLDER, `${year}.json`);

    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing file: ${filePath}. Please add ${year}.json.`);
    }

    const jsonData = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    const yearData = getYearData(jsonData, year);
    const events = convertEvents(yearData, year);

    const sourceKeys = new Set(events.map(event => event.eventKey));
    await CalendarEvent.updateMany(
      {
        year,
        eventKey: { $nin: Array.from(sourceKeys) },
      },
      { $set: { active: false } },
    );

    if (events.length === 0) {
      yearResults.push({ year, imported: 0 });
      continue;
    }

    const operations = events.map(event => ({
      updateOne: {
        filter: { eventKey: event.eventKey },
        update: {
          $set: {
            name: event.name,
            gujaratiName: event.gujaratiName,
            hindiName: event.hindiName,
            date: event.date,
            year: event.year,
            category: event.category,
            religion: event.religion,
            states: event.states,
            description: event.description,
            source: event.source,
            sourceUrl: event.sourceUrl,
            attribution: event.attribution,
            active: event.active,
          },
          // Keep any existing admin verification unchanged.
          $setOnInsert: {
            eventKey: event.eventKey,
            verified: false,
          },
        },
        upsert: true,
      },
    }));

    const result = await CalendarEvent.bulkWrite(operations, {
      ordered: false,
    });

    const imported = (result.upsertedCount || 0) + (result.modifiedCount || 0);

    totalImported += imported;
    totalSkipped += events.length - imported;

    yearResults.push({
      year,
      totalEvents: events.length,
      importedOrUpdated: imported,
    });

    console.log(`${year}: ${events.length} events processed successfully.`);
  }

  return {
    success: true,
    message: 'Calendar synchronization completed.',
    years: yearResults,
    totalImportedOrUpdated: totalImported,
    unchanged: totalSkipped,
  };
}

module.exports = { convertEvents, syncCalendar };
