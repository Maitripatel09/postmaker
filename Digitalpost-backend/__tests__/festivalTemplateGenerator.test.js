const test = global.test || require('node:test').test;
const assert = require('node:assert/strict');
const posterManifest = require('../src/data/generatedFestivalPosters.json');
const { generateFestivalTemplates } = require('../src/services/festivalTemplateGenerator');

test('festival generator upserts all manifest poster versions', async () => {
  let operations = [];
  const model = {
    bulkWrite: async bulkOperations => {
      operations = bulkOperations;
      return { upsertedCount: bulkOperations.length, modifiedCount: 0 };
    },
  };

  await generateFestivalTemplates(model);

  const byCatalogKey = new Map(
    operations.map(operation => [
      operation.updateOne.filter.catalogKey,
      operation.updateOne.update.$set,
    ]),
  );

  for (const [catalogKey, manifestKey] of [
    ['auto_christmas_en_v7', 'christmas_v7'],
    ['auto_new-year_en_v6', 'new-year_v6'],
    ['auto_makar-sankranti_en_v1', 'makarsankranti_v1'],
  ]) {
    assert.equal(
      byCatalogKey.get(catalogKey)?.backgroundUrl,
      posterManifest[manifestKey],
      `${manifestKey} should be included in generated templates`,
    );
  }
});
