require('dotenv').config();
const mongoose = require('mongoose');
const { getTemplatesForDate, getUpcomingFestivalTemplates } = require('../src/services/templateRotationService');

async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('--- TEST 1: Diwali 2026-11-08 ---');
  const diwaliRes = await getTemplatesForDate('2026-11-08');
  console.log('Events found:', diwaliRes.events.map(e => e.name));
  console.log('Templates matched:', diwaliRes.templates.length);
  diwaliRes.templates.forEach(t => console.log('  -', t.title, `[${t.language}]`, t.backgroundUrl));

  console.log('--- TEST 2: Date with no festival (2026-06-15) ---');
  const emptyRes = await getTemplatesForDate('2026-06-15');
  console.log('Events:', emptyRes.events.length, 'Templates:', emptyRes.templates.length);

  console.log('--- TEST 3: Upcoming festivals (next 45 days) ---');
  const upcomingRes = await getUpcomingFestivalTemplates(45);
  console.log('Upcoming count:', upcomingRes.festivals.length);
  upcomingRes.festivals.forEach(f => {
    console.log(`  * ${f.festival} (${f.date}) in ${f.daysUntil} days: ${f.templates.length} templates`);
  });

  await mongoose.disconnect();
}

test().catch(err => {
  console.error(err);
  process.exit(1);
});
