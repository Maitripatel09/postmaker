const test = global.test || require('node:test').test;
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const STARTER_TEMPLATES = require('../src/data/starterTemplates');
const seedStarterTemplates = require('../src/services/seedStarterTemplates');

test('starter template catalog contains unique, complete entries', () => {
  const keys = STARTER_TEMPLATES.map((template) => template.catalogKey);

  assert.strictEqual(STARTER_TEMPLATES.length, 27);
  assert.strictEqual(new Set(keys).size, keys.length);

  for (const template of STARTER_TEMPLATES) {
    assert.ok(template.title);
    assert.ok(template.category);
    assert.ok(template.catalogKey.startsWith('festival-'));
    if (/^https?:\/\//i.test(template.backgroundUrl)) {
      assert.match(template.backgroundUrl, /^https:\/\/(?:i\.pinimg\.com|res\.cloudinary\.com)\//);
    } else {
      assert.match(
        template.backgroundUrl,
        /^\/assets\/templates\/.+\.(?:jpg|jpeg|png)$/i,
      );
      const assetName = path.basename(template.backgroundUrl);
      assert.ok(
        fs.existsSync(path.join(__dirname, '../src/data/templates', assetName)),
        `Missing artwork for ${template.catalogKey}: ${assetName}`,
      );
    }
    assert.ok(Array.isArray(template.tags));
    assert.strictEqual(template.mediaType, 'image');
  }

  const localized = STARTER_TEMPLATES.filter(template => template.translations);
  assert.strictEqual(localized.length, STARTER_TEMPLATES.length);
  for (const template of localized) {
    for (const language of ['en', 'hi', 'gu']) {
      assert.ok(template.translations[language].title);
      assert.strictEqual(
        typeof template.translations[language].defaultText,
        'string',
      );
      assert.strictEqual(
        template.translations[language].backgroundUrl,
        template.backgroundUrl,
      );
    }
  }

  const suppliedArtworkCounts = {
    dhanteras: 4,
    diwali: 8,
    'kali-chaudas': 1,
    'gujarati-new-year': 1,
    christmas: 4,
    'new-year': 6,
    sankranti: 2,
    holi: 1,
  };
  for (const [festivalKey, expectedCount] of Object.entries(suppliedArtworkCounts)) {
    const festivalTemplates = STARTER_TEMPLATES.filter(template =>
      template.catalogKey.startsWith(`festival-upcoming-${festivalKey}-`),
    );
    assert.strictEqual(
      festivalTemplates.length,
      expectedCount,
      `${festivalKey} should show only its supplied artwork`,
    );
    assert.strictEqual(
      new Set(festivalTemplates.map(template => template.backgroundUrl)).size,
      expectedCount,
      `${festivalKey} should have distinct supplied backgrounds`,
    );
  }
});

test('starter catalog seeds with upserts and does not overwrite existing edits', async () => {
  const batches = [];
  const model = {
    bulkWrite: async (operations, options) => {
      batches.push({ operations, options });
      return { upsertedCount: operations.length };
    },
  };

  const added = await seedStarterTemplates(model);
  const [seedBatch, backgroundBatch, translationBatch, missingTranslationBatch] = batches;

  assert.strictEqual(added, STARTER_TEMPLATES.length);
  assert.strictEqual(seedBatch.operations.length, STARTER_TEMPLATES.length);
  assert.deepStrictEqual(seedBatch.options, { ordered: true });
  assert.strictEqual(backgroundBatch.operations.length, STARTER_TEMPLATES.length);
  assert.strictEqual(
    translationBatch.operations.length,
    STARTER_TEMPLATES.length * 3,
  );
  assert.strictEqual(
    missingTranslationBatch.operations.length,
    STARTER_TEMPLATES.length,
  );

  for (const operation of seedBatch.operations) {
    assert.strictEqual(operation.updateOne.upsert, true);
    assert.ok(operation.updateOne.update.$setOnInsert);
    assert.strictEqual(operation.updateOne.update.$set, undefined);
  }

  for (const operation of backgroundBatch.operations) {
    const filter = operation.updateOne.filter;
    assert.ok(filter.catalogKey);
    assert.ok(
      filter.$or.some(
        condition =>
          condition.backgroundUrl?.source ===
          '^https?:\\/\\/images\\.unsplash\\.com\\/',
      ),
    );
    assert.ok(
      filter.$or.some(
        condition =>
          condition.backgroundUrl?.test(
            `/assets/templates/${filter.catalogKey}.jpg`,
          ),
      ),
    );
    assert.ok(operation.updateOne.update.$set.backgroundUrl);
  }

  for (const operation of translationBatch.operations) {
    const updatedField = Object.keys(operation.updateOne.update.$set).find(
      field => field.startsWith('translations.'),
    );
    assert.match(updatedField, /^translations\.(en|hi|gu)\.backgroundUrl$/);
    assert.ok(
      operation.updateOne.filter.$or.some(
        condition =>
          condition[updatedField]?.source ===
          '^https?:\\/\\/images\\.unsplash\\.com\\/',
      ),
    );
    assert.ok(
      operation.updateOne.filter.$or.some(
        condition =>
          condition[updatedField]?.test(
            `/assets/templates/${operation.updateOne.filter.catalogKey}.jpg`,
          ),
      ),
    );
    assert.ok(operation.updateOne.update.$set[updatedField]);
  }

  for (const operation of missingTranslationBatch.operations) {
    assert.strictEqual(operation.updateOne.upsert, undefined);
    assert.deepStrictEqual(operation.updateOne.filter.translations, {
      $exists: false,
    });
    assert.ok(operation.updateOne.update.$set.translations);
    assert.strictEqual(operation.updateOne.update.$set.language, 'all');
  }
});
