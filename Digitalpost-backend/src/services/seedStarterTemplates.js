const STARTER_TEMPLATES = require('../data/starterTemplates');

async function seedStarterTemplates(Template) {
  const operations = STARTER_TEMPLATES.map((template) => ({
    updateOne: {
      filter: { catalogKey: template.catalogKey },
      update: { $setOnInsert: template },
      upsert: true,
    },
  }));

  const result = await Template.bulkWrite(operations, { ordered: true });

  const backgroundUpdates = STARTER_TEMPLATES.map((template) => ({
    updateOne: {
      filter: {
        catalogKey: template.catalogKey,
        $or: [
          { backgroundUrl: /^https?:\/\/images\.unsplash\.com\// },
          { backgroundUrl: /^\/assets\/templates\// },
        ],
      },
      update: { $set: { backgroundUrl: template.backgroundUrl } },
    },
  }));
  await Template.bulkWrite(backgroundUpdates, { ordered: true });

  const translationUpdates = STARTER_TEMPLATES.flatMap((template) =>
    ['en', 'hi', 'gu'].map((language) => ({
    updateOne: {
      filter: {
        catalogKey: template.catalogKey,
        $or: [
          {
            [`translations.${language}.backgroundUrl`]:
              /^https?:\/\/images\.unsplash\.com\//,
          },
          {
            [`translations.${language}.backgroundUrl`]:
              /^\/assets\/templates\//,
          },
        ],
      },
      update: {
        $set: {
          [`translations.${language}.backgroundUrl`]:
            template.translations[language].backgroundUrl,
        },
      },
    },
    })),
  );

  await Template.bulkWrite(translationUpdates, { ordered: true });

  const missingTranslationUpdates = STARTER_TEMPLATES.map((template) => ({
    updateOne: {
      filter: {
        catalogKey: template.catalogKey,
        translations: { $exists: false },
      },
      update: {
        $set: {
          translations: template.translations,
          language: 'all',
        },
      },
    },
  }));

  await Template.bulkWrite(missingTranslationUpdates, { ordered: true });
  return result.upsertedCount;
}

module.exports = seedStarterTemplates;
