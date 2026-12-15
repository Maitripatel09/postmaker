const test = global.test || require('node:test').test;
const assert = require('node:assert/strict');

const {
  buildPublicFilter,
  enrichTemplateMedia,
} = require('../src/controllers/templateController');
const {
  deriveCloudinaryVideoThumbnail,
} = require('../src/services/cloudinaryUploadService');
const {
  inferMetadataFromPublicId,
} = require('../src/services/cloudinaryTemplateSyncService');
const {
  getAiCapabilities,
  buildEnhancedPrompt,
} = require('../src/services/aiGenerationService');

test('templateController supports comma-separated Inspiring categories case-insensitively', () => {
  const filter = buildPublicFilter({
    categories: 'Good Morning, Devotional, Sports',
    mediaType: 'video',
    language: 'gu',
  });

  assert.strictEqual(filter.isActive, true);
  assert.strictEqual(filter.mediaType, 'video');
  assert.deepStrictEqual(filter.language, { $in: ['all', 'gu'] });
  assert.strictEqual(filter.category.$in.length, 3);
  assert.strictEqual(filter.category.$in[0].test('good morning'), true);
  assert.strictEqual(filter.category.$in[0].test('Good Morning Extra'), false);
});

test('templateController supports exactCategory=true to prevent cross-category mixing', () => {
  const filter = buildPublicFilter({
    category: 'Real Estate',
    exactCategory: 'true',
  });

  assert.deepStrictEqual(filter.category, {
    $regex: '^Real Estate$',
    $options: 'i',
  });
});

test('templateController derives Cloudinary jpg thumbnail for video templates lacking thumbnailUrl', () => {
  const videoUrl =
    'https://res.cloudinary.com/demo/video/upload/v1700000/sample_clip.mp4';
  const thumb = deriveCloudinaryVideoThumbnail(videoUrl);
  assert.strictEqual(
    thumb,
    'https://res.cloudinary.com/demo/video/upload/so_0/v1700000/sample_clip.jpg'
  );

  const enriched = enrichTemplateMedia({
    title: 'Morning Video',
    mediaType: 'video',
    backgroundUrl: videoUrl,
  });
  assert.strictEqual(enriched.thumbnailUrl, thumb);

  const animatedMp4 =
    'https://res.cloudinary.com/aeonotef/image/upload/f_mp4/v1797242974/digitalpost/inspiring/good-morning/video-good-morning.mp4';
  assert.strictEqual(
    deriveCloudinaryVideoThumbnail(animatedMp4),
    'https://res.cloudinary.com/aeonotef/image/upload/f_jpg/v1797242974/digitalpost/inspiring/good-morning/video-good-morning.jpg'
  );
});

test('cloudinaryTemplateSyncService infers Inspiration categories and localized metadata from publicId', () => {
  const gm = inferMetadataFromPublicId('digitalpost/inspiring/good-morning/gm-lotus');
  assert.strictEqual(gm.category, 'Good Morning');
  assert.ok(gm.translations.gu.title.length > 0);

  const dev = inferMetadataFromPublicId('digitalpost/inspiring/devotional/dev-arti');
  assert.strictEqual(dev.category, 'Devotional');
});

test('aiGenerationService getAiCapabilities exposes boolean flags without leaking secrets', () => {
  const caps = getAiCapabilities();
  assert.strictEqual(typeof caps.textToImage, 'boolean');
  assert.strictEqual(typeof caps.textToVideo, 'boolean');
  assert.strictEqual(typeof caps.imageToVideo, 'boolean');
  assert.strictEqual(typeof caps.cloudinaryConfigured, 'boolean');
  assert.strictEqual(Object.prototype.hasOwnProperty.call(caps, 'apiKey'), false);
});

test('aiGenerationService buildEnhancedPrompt incorporates category and language hint', () => {
  const prompt = buildEnhancedPrompt({
    prompt: 'Sunrise lotus temple',
    category: 'Devotional',
    language: 'hi',
    mediaType: 'image',
  });
  assert.ok(prompt.includes('Sunrise lotus temple'));
  assert.ok(prompt.includes('Devotional'));
  assert.ok(prompt.includes('Hindi'));
});
