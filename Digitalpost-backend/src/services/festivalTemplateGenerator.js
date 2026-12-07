const fs = require('fs');
const path = require('path');
const {
  normalizeFestivalKey,
  getConfigForFestival,
} = require('./festivalTemplateConfig');

const DATA_FOLDER = path.join(__dirname, '../data/calendar');
const YEARS = [2026, 2027, 2028, 2029, 2030];
const LANGUAGES = ['en', 'hi', 'gu'];

/**
 * Parses date string like "January 14, 2026, Wednesday" into ISO YYYY-MM-DD
 */
function parseDate(dateLabel, expectedYear) {
  const match = String(dateLabel).match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);
  if (!match) return null;
  const monthName = match[1];
  const day = Number(match[2]);
  const year = Number(match[3]);
  const dateObject = new Date(`${monthName} ${day}, ${year} 00:00:00`);
  if (isNaN(dateObject.getTime())) return null;
  const month = String(dateObject.getMonth() + 1).padStart(2, '0');
  const d = String(dateObject.getDate()).padStart(2, '0');
  return `${year}-${month}-${d}`;
}

/**
 * Discovers and groups all unique festivals across the 2026-2030 calendar JSONs.
 */
function discoverUniqueFestivals() {
  const festivalsMap = new Map();

  for (const year of YEARS) {
    const filePath = path.join(DATA_FOLDER, `${year}.json`);
    if (!fs.existsSync(filePath)) {
      console.warn(`[TemplateGenerator] Notice: Calendar file ${year}.json not found at ${filePath}`);
      continue;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const jsonData = JSON.parse(raw);
      const yearData = jsonData[String(year)] || {};

      for (const dates of Object.values(yearData)) {
        if (!dates || typeof dates !== 'object') continue;
        for (const [dateLabel, dayEvents] of Object.entries(dates)) {
          const events = Array.isArray(dayEvents) ? dayEvents : [dayEvents];
          for (const ev of events) {
            if (!ev || !ev.event) continue;
            const rawName = String(ev.event).trim();
            const rawType = ev.type || 'Religional Festival';
            const key = normalizeFestivalKey(rawName);
            const isoDate = parseDate(dateLabel, year);

            if (!festivalsMap.has(key)) {
              const config = getConfigForFestival(rawName, rawType);
              festivalsMap.set(key, {
                key,
                originalName: rawName,
                category: config.category,
                rawType,
                config,
                dates: [],
              });
            }

            if (isoDate) {
              festivalsMap.get(key).dates.push(isoDate);
            }
          }
        }
      }
    } catch (parseErr) {
      console.error(`[TemplateGenerator] Error reading calendar ${year}.json:`, parseErr.message);
    }
  }

  return Array.from(festivalsMap.values());
}

/**
 * Generates and upserts each supplied poster variant in 3 languages (en, hi, gu).
 * @param {import('mongoose').Model} TemplateModel - The Mongoose Template model
 * @returns {Promise<{ totalFestivals: number, inserted: number, updated: number, skipped: number, totalVariants: number }>}
 */
function getPosterVariants(posterManifest, festivalKey, fallbackUrl) {
  const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  const normalizedFestivalKey = normalize(festivalKey);
  const variants = Object.entries(posterManifest)
    .map(([manifestKey, url]) => {
      const match = manifestKey.match(/^(.+)_v(\d+)$/i);
      if (!match || normalize(match[1]) !== normalizedFestivalKey || !url) {
        return null;
      }

      return { version: Number(match[2]), url };
    })
    .filter(Boolean)
    .sort((left, right) => left.version - right.version);

  return variants.length > 0
    ? variants
    : [{ version: 1, url: fallbackUrl }];
}

async function generateFestivalTemplates(TemplateModel) {
  if (!TemplateModel) {
    throw new Error('[TemplateGenerator] Template model is required');
  }

  console.log('[TemplateGenerator] Scanning 2026-2030 calendar data for festivals...');
  const festivals = discoverUniqueFestivals();
  console.log(`[TemplateGenerator] Discovered ${festivals.length} unique festivals.`);

  let posterManifest = {};
  try {
    const manifestPath = path.join(__dirname, '..', 'data', 'generatedFestivalPosters.json');
    if (fs.existsSync(manifestPath)) {
      posterManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    }
  } catch {}

  const bulkOps = [];
  let totalVariants = 0;

  for (const festival of festivals) {
    const { key, originalName, category, config, dates } = festival;
    const posterVariants = getPosterVariants(
      posterManifest,
      key,
      config.backgroundUrl,
    );
    dates.sort();

    for (const poster of posterVariants) {
      for (const lang of LANGUAGES) {
        totalVariants++;
        const catalogKey = `auto_${key}_${lang}_v${poster.version}`;
        const greeting = config.greetings[lang] || config.greetings.en || `Happy ${originalName}`;

        const getTitle = language => {
          if (poster.version > 1) {
            const suffix =
              language === 'hi'
                ? `पोस्टर ${poster.version}`
                : language === 'gu'
                  ? `પોસ્ટર ${poster.version}`
                  : `Poster ${poster.version}`;
            return `${originalName} ${suffix}`;
          }

          return language === 'en'
            ? `${originalName} Greeting`
            : language === 'hi'
              ? `${originalName} शुभकामना`
              : `${originalName} શુભેચ્છા`;
        };
        const title = getTitle(lang);

        const tags = Array.from(
          new Set([
            key,
            originalName.toLowerCase(),
            category.toLowerCase(),
            lang,
            ...(config.tags || []),
          ])
        );

        const templateDoc = {
          catalogKey,
          festivalKey: key,
          title,
          category,
          tags,
          backgroundUrl: poster.url,
          defaultText: greeting,
          recommendedTextColor: config.textColor || '#FFFFFF',
          defaultFontSize: 28,
          language: lang,
          mediaType: 'image',
          isActive: true,
          isAutoGenerated: true,
          sortOrder: poster.version,
          source: 'auto',
          translations: {
            en: {
              title: getTitle('en'),
              defaultText: config.greetings.en || greeting,
              backgroundUrl: poster.url,
              recommendedTextColor: config.textColor,
            },
            hi: {
              title: getTitle('hi'),
              defaultText: config.greetings.hi || greeting,
              backgroundUrl: poster.url,
              recommendedTextColor: config.textColor,
            },
            gu: {
              title: getTitle('gu'),
              defaultText: config.greetings.gu || greeting,
              backgroundUrl: poster.url,
              recommendedTextColor: config.textColor,
            },
          },
        };

        bulkOps.push({
          updateOne: {
            filter: { catalogKey },
            update: {
              $set: templateDoc,
              $setOnInsert: { createdAt: new Date() },
            },
            upsert: true,
          },
        });
      }
    }
  }

  if (bulkOps.length === 0) {
    return {
      totalFestivals: festivals.length,
      inserted: 0,
      updated: 0,
      skipped: 0,
      totalVariants: 0,
    };
  }

  console.log(`[TemplateGenerator] Executing MongoDB bulkWrite with ${bulkOps.length} operations...`);
  const result = await TemplateModel.bulkWrite(bulkOps, { ordered: false });

  const inserted = result.upsertedCount || 0;
  const updated = result.modifiedCount || 0;
  const skipped = bulkOps.length - (inserted + updated);

  console.log(
    `[TemplateGenerator] Festival template generation complete! ` +
      `Festivals: ${festivals.length}, Total Variants: ${totalVariants}, ` +
      `Inserted: ${inserted}, Updated: ${updated}, Matched/Unchanged: ${skipped}`
  );

  return {
    totalFestivals: festivals.length,
    inserted,
    updated,
    skipped,
    totalVariants,
  };
}

module.exports = {
  discoverUniqueFestivals,
  generateFestivalTemplates,
};
