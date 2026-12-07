const test = global.test || require('node:test').test;
const assert = require('node:assert/strict');
const calendar2027 = require('../src/data/calendar/2027.json');
const { convertEvents } = require('../src/services/calendarSyncService');

test('calendar sync imports every event in dates represented as arrays', () => {
  const events = convertEvents(calendar2027['2027'], 2027);
  const sameDayEvents = events.filter(event => event.date === '2027-01-14');

  assert.deepEqual(
    sameDayEvents.map(event => event.name),
    ['Lohri', 'Makar Sankranti'],
  );
  assert.ok(events.some(event => event.name === 'Narak Chaturdashi'));
  assert.ok(events.some(event => event.name === 'Kali Chaudas'));
  assert.ok(events.some(event => event.name === 'Gujarati New Year'));
});
