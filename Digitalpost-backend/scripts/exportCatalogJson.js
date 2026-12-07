/**
 * exportCatalogJson.js
 * Exports all active templates from MongoDB into a complete catalog.json file
 * compatible with the Maitripatel09/digitalpost-assets structure.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Template = require('../src/models/Template');

async function exportCatalog() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is not set in .env');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  // Load existing base catalog for stickers & backgrounds if available
  const baseCatalogPath = path.resolve(__dirname, '..', '..', 'catalog.json');
  let baseCatalog = { version: 1, stickers: { categories: [], items: [] }, backgrounds: { items: [] }, templates: { items: [] } };

  if (fs.existsSync(baseCatalogPath)) {
    try {
      baseCatalog = JSON.parse(fs.readFileSync(baseCatalogPath, 'utf8'));
      console.log(`Loaded base catalog from ${baseCatalogPath}`);
    } catch (e) {
      console.warn('Could not parse base catalog:', e.message);
    }
  }

  // Query all active templates from MongoDB
  const templates = await Template.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean();
  console.log(`Found ${templates.length} active templates in database`);

  const templateItems = templates.map((t, idx) => {
    let bgPath = t.backgroundUrl || '';
    if (bgPath.includes('/image/upload/')) {
      bgPath = bgPath.split('/image/upload/')[1];
    }

    return {
      id: t.catalogKey || `t_${String(idx + 1).padStart(4, '0')}`,
      title: t.title,
      category: t.category,
      festivalKey: t.festivalKey || undefined,
      language: t.language || 'en',
      tags: t.tags || [],
      backgroundCloudinaryPath: bgPath,
      textColor: t.textColor || '#FFFFFF',
      defaultText: t.defaultText || t.title,
    };
  });

  const completeCatalog = {
    version: 1,
    exportedAt: new Date().toISOString(),
    stickers: baseCatalog.stickers || { categories: [], items: [] },
    backgrounds: baseCatalog.backgrounds || { items: [] },
    templates: {
      count: templateItems.length,
      items: templateItems,
    },
  };

  const exportDir = path.resolve(__dirname, '..', 'exports');
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  const exportFilePath = path.join(exportDir, 'catalog.json');
  fs.writeFileSync(exportFilePath, JSON.stringify(completeCatalog, null, 2), 'utf8');
  console.log(`Successfully exported ${templateItems.length} templates to ${exportFilePath}`);

  await mongoose.disconnect();
  console.log('Done!');
}

exportCatalog().catch(err => {
  console.error('Export failed:', err);
  process.exit(1);
});
