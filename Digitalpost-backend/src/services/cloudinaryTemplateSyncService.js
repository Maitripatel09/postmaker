const { Buffer } = require('node:buffer');
const STARTER_TEMPLATES = require('../data/starterTemplates');
const { deriveCloudinaryVideoThumbnail } = require('./cloudinaryUploadService');

const IGNORED_PUBLIC_IDS = new Set([
  'sample',
  'main-sample',
  'cld-sample',
  'cld-sample-2',
  'cld-sample-3',
  'cld-sample-4',
  'cld-sample-5',
]);

const INSPIRING_PUBLIC_RULES = [
  {
    match: /(?:^|[_/-])(good[-_]?morning|gm\d*|suprabhat)(?:$|[_/-])/i,
    category: 'Good Morning',
    subCategory: 'Good Morning',
    title: { en: 'Good Morning Poster', hi: 'सुप्रभात पोस्टर', gu: 'સુપ્રભાત પોસ્ટર' },
    defaultText: { en: 'Good Morning! Have a Bright Day', hi: 'सुप्रभात! आपका दिन शुभ हो', gu: 'સુપ્રભાત! આપનો દિવસ શુભ રહે' },
    tags: ['good morning', 'morning', 'suprabhat', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(good[-_]?afternoon|afternoon)(?:$|[_/-])/i,
    category: 'Good Afternoon',
    subCategory: 'Good Afternoon',
    title: { en: 'Good Afternoon Poster', hi: 'शुभ दोपहर पोस्टर', gu: 'શુભ બપોર પોસ્ટર' },
    defaultText: { en: 'Good Afternoon! Keep Shining', hi: 'शुभ दोपहर! आगे बढ़ते रहें', gu: 'શુભ બપોર! સતત પ્રગતિ કરો' },
    tags: ['good afternoon', 'afternoon', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(good[-_]?evening|evening|sandhya)(?:$|[_/-])/i,
    category: 'Good Evening',
    subCategory: 'Good Evening',
    title: { en: 'Good Evening Poster', hi: 'शुभ संध्या पोस्टर', gu: 'શુભ સાંજ પોસ્ટર' },
    defaultText: { en: 'Good Evening! Wishing You Peace', hi: 'शुभ संध्या! शांति और आनंद', gu: 'શુભ સાંજ! શાંતિ અને આનંદ' },
    tags: ['good evening', 'evening', 'shubh sandhya', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(good[-_]?night|gn\d*|ratri|night)(?:$|[_/-])/i,
    category: 'Good Night',
    subCategory: 'Good Night',
    title: { en: 'Good Night Poster', hi: 'शुभ रात्रि पोस्टर', gu: 'શુભ રાત્રિ પોસ્ટર' },
    defaultText: { en: 'Good Night! Sweet Dreams', hi: 'शुभ रात्रि! सुखद स्वप्न', gu: 'શુભ રાત્રિ! મીઠા સપના' },
    tags: ['good night', 'night', 'shubh ratri', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(motivation(?:al)?|prerna|success)(?:$|[_/-])/i,
    category: 'Motivation',
    subCategory: 'Motivation',
    title: { en: 'Motivational Poster', hi: 'प्रेरणादायक विचार', gu: 'પ્રેરણાદાયક વિચારો' },
    defaultText: { en: 'Dream Big, Work Hard, Stay Focused', hi: 'सपने बड़े देखें और मेहनत करें', gu: 'મોટા સપના જુઓ અને મહેનત કરો' },
    tags: ['motivation', 'motivational', 'prerna', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(good[-_]?thoughts?|thoughts?|suvichar|vichar|quotes?)(?:$|[_/-])/i,
    category: 'Good Thoughts',
    subCategory: 'Good Thoughts',
    title: { en: 'Good Thoughts Suvichar', hi: 'सुविचार पोस्टर', gu: 'સુવિચાર પોસ્ટર' },
    defaultText: { en: 'Positive Thoughts Create a Brighter Life', hi: 'सकारात्मक विचार जीवन बदलते हैं', gu: 'સકારાત્મક વિચારો જીવન ઉજ્જવળ બનાવે છે' },
    tags: ['good thoughts', 'suvichar', 'vichar', 'quotes', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(devotional|bhakti|bhagwan|temple|mandir|prayer)(?:$|[_/-])/i,
    category: 'Devotional',
    subCategory: 'Devotional',
    title: { en: 'Devotional Bhakti Poster', hi: 'भक्ति पोस्टर', gu: 'ભક્તિ પોસ્ટર' },
    defaultText: { en: 'Faith, Devotion & Inner Peace', hi: 'श्रद्धा, भक्ति और शांति', gu: 'શ્રદ્ધા, ભક્તિ અને શાંતિ' },
    tags: ['devotional', 'bhakti', 'mandir', 'god', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(happy[-_]?sunday|sunday)(?:$|[_/-])/i,
    category: 'Happy Sunday',
    subCategory: 'Happy Sunday',
    title: { en: 'Happy Sunday Poster', hi: 'शुभ रविवार पोस्टर', gu: 'શુભ રવિવાર પોસ્ટર' },
    defaultText: { en: 'Happy Sunday! Relax & Recharge', hi: 'शुभ रविवार! विश्राम और आनंद', gu: 'શુભ રવિવાર! આરામ અને આનંદ' },
    tags: ['happy sunday', 'sunday', 'inspiring', 'cloudinary'],
  },
  {
    match: /(?:^|[_/-])(sports?|cricket|fitness)(?:$|[_/-])/i,
    category: 'Sports',
    subCategory: 'Sports',
    title: { en: 'Sports Spirit Poster', hi: 'खेल भावना पोस्टर', gu: 'રમતગમત પોસ્ટર' },
    defaultText: { en: 'Play With Passion & Teamwork', hi: 'जुनून और टीम भावना के साथ खेलें', gu: 'જુસ્સા અને ટીમ ભાવના સાથે રમો' },
    tags: ['sports', 'fitness', 'inspiring', 'cloudinary'],
  },
];

function inferMetadataFromPublicId(publicId) {
  const fullId = String(publicId || '');
  const cleanId = fullId.split('/').pop() || 'template';
  const lower = cleanId.toLowerCase();

  for (const rule of INSPIRING_PUBLIC_RULES) {
    if (rule.match.test(fullId) || rule.match.test(cleanId)) {
      return {
        category: rule.category,
        subCategory: rule.subCategory,
        title: rule.title.en,
        defaultText: rule.defaultText.en,
        translations: {
          en: { title: rule.title.en, defaultText: rule.defaultText.en },
          hi: { title: rule.title.hi, defaultText: rule.defaultText.hi },
          gu: { title: rule.title.gu, defaultText: rule.defaultText.gu },
        },
        tags: rule.tags,
      };
    }
  }

  if (lower.includes('dhanteras')) {
    return {
      category: 'Dhanteras',
      title: 'Dhanteras Prosperity Poster',
      defaultText: 'Happy Dhanteras',
      tags: ['dhanteras', 'gold', 'festival', 'cloudinary'],
    };
  }
  if (lower.includes('navratri')) {
    return {
      category: 'Navratri',
      title: 'Shubh Navratri Poster',
      defaultText: 'Happy Navratri',
      tags: ['navratri', 'garba', 'festival', 'cloudinary'],
    };
  }
  if (lower.includes('diwali')) {
    return {
      category: 'Diwali',
      title: 'Diwali Celebration Poster',
      defaultText: 'Happy Diwali',
      tags: ['diwali', 'deepavali', 'festival', 'cloudinary'],
    };
  }
  if (lower.includes('new-year') || lower.includes('saal-mubarak')) {
    return {
      category: 'New Year',
      title: 'New Year Celebration Poster',
      defaultText: 'Happy New Year',
      tags: ['new year', 'celebration', 'cloudinary'],
    };
  }
  if (lower.includes('hiring')) {
    return {
      category: 'Business',
      title: 'We Are Hiring Business Poster',
      defaultText: 'We Are Hiring! Join Our Team',
      tags: ['business', 'hiring', 'recruitment', 'marketing', 'cloudinary'],
    };
  }
  if (lower.startsWith('gm')) {
    return {
      category: 'Good Morning',
      title: 'Good Morning Wishes Poster',
      defaultText: 'Good Morning! Have a Productive Day',
      tags: ['good morning', 'greetings', 'daily', 'cloudinary'],
    };
  }
  if (/^bg\d+$/i.test(lower)) {
    const num = lower.replace(/\D/g, '');
    return {
      category: 'Business',
      title: `Business Background Design ${num}`,
      defaultText: 'Grow Your Business With Us',
      tags: ['background', 'business', 'marketing', 'poster', 'cloudinary'],
    };
  }
  if (lower.startsWith('digitalpost/festivals/') || publicId.startsWith('digitalpost/festivals/')) {
    const slug = cleanId.replace(/_v\d+$/i, '');
    const readable = slug
      .split('-')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
    return {
      category: readable || 'Festival',
      title: `${readable} Poster`,
      defaultText: `Happy ${readable}`,
      tags: [slug, 'festival', 'cloudinary'],
    };
  }

  return {
    category: 'Business',
    title: `Creative Poster ${cleanId.slice(0, 12)}`,
    defaultText: 'Promote Your Business Today',
    tags: ['creative', 'business', 'marketing', 'cloudinary'],
  };
}

/**
 * Fetches image or video resources from Cloudinary using env credentials.
 */
async function fetchCloudinaryResources(resourceType = 'image') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.warn('[CloudinarySync] Cloudinary env vars missing; skipping remote fetch.');
    return [];
  }

  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
  const resources = [];
  let nextCursor = null;

  do {
    const url =
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${encodeURIComponent(resourceType)}?max_results=500` +
      (nextCursor ? `&next_cursor=${encodeURIComponent(nextCursor)}` : '');

    const response = await fetch(url, {
      headers: { Authorization: `Basic ${auth}` },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Cloudinary ${resourceType} API error (${response.status}): ${text}`);
    }

    const data = await response.json();
    if (Array.isArray(data.resources)) {
      resources.push(...data.resources);
    }
    nextCursor = data.next_cursor || null;
  } while (nextCursor);

  return resources;
}

async function fetchCloudinaryImages() {
  return fetchCloudinaryResources('image');
}

/**
 * Syncs Cloudinary images and videos into the Template collection without duplicating starter templates.
 */
async function syncCloudinaryTemplates(TemplateModel) {
  const [imageResources, videoResources] = await Promise.all([
    fetchCloudinaryResources('image'),
    fetchCloudinaryResources('video').catch((err) => {
      console.warn('[CloudinarySync] Video resource fetch skipped:', err.message);
      return [];
    }),
  ]);

  const resources = [
    ...imageResources.map((r) => ({ ...r, _mediaType: 'image' })),
    ...videoResources.map((r) => ({ ...r, _mediaType: 'video' })),
  ];

  if (resources.length === 0) {
    return { fetched: 0, upserted: 0, modified: 0 };
  }

  const existingUrls = new Set(STARTER_TEMPLATES.map((t) => t.backgroundUrl));
  let posterManifestUrls = new Set();
  try {
    const manifest = require('../data/generatedFestivalPosters.json');
    posterManifestUrls = new Set(Object.values(manifest));
  } catch {
    // Ignore if manifest missing
  }

  const ops = [];
  let sortIndex = 200;

  for (const res of resources) {
    if (!res?.secure_url || !res?.public_id) continue;
    if (IGNORED_PUBLIC_IDS.has(res.public_id)) continue;

    // Skip images already mapped in starterTemplates or festival poster generator
    if (existingUrls.has(res.secure_url) || posterManifestUrls.has(res.secure_url)) {
      continue;
    }

    const mediaType = res._mediaType === 'video' ? 'video' : 'image';
    const safeSlug = res.public_id.replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase();
    const catalogKey =
      mediaType === 'video' ? `cloudinary_video_${safeSlug}` : `cloudinary_${safeSlug}`;
    const meta = inferMetadataFromPublicId(res.public_id);
    const thumbnailUrl =
      mediaType === 'video' ? deriveCloudinaryVideoThumbnail(res.secure_url) : res.secure_url;
    const baseTranslations = meta.translations || {
      en: { title: meta.title, defaultText: meta.defaultText },
      hi: { title: meta.title, defaultText: meta.defaultText },
      gu: { title: meta.title, defaultText: meta.defaultText },
    };

    const templateDoc = {
      catalogKey,
      publicId: res.public_id,
      title: meta.title,
      category: meta.category,
      subCategory: meta.subCategory || '',
      tags: meta.tags,
      backgroundUrl: res.secure_url,
      thumbnailUrl,
      defaultText: meta.defaultText,
      recommendedTextColor: '#FFFFFF',
      defaultFontSize: 30,
      language: 'all',
      mediaType,
      isActive: true,
      sortOrder: sortIndex++,
      source: 'cloudinary',
      translations: {
        en: {
          title: baseTranslations.en.title,
          defaultText: baseTranslations.en.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
        hi: {
          title: baseTranslations.hi.title,
          defaultText: baseTranslations.hi.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
        gu: {
          title: baseTranslations.gu.title,
          defaultText: baseTranslations.gu.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
      },
    };

    ops.push({
      updateOne: {
        filter: { $or: [{ catalogKey }, { publicId: res.public_id }] },
        update: { $setOnInsert: templateDoc },
        upsert: true,
      },
    });
  }

  if (ops.length === 0) {
    return { fetched: resources.length, upserted: 0, modified: 0 };
  }

  const result = await TemplateModel.bulkWrite(ops, { ordered: false });
  return {
    fetched: resources.length,
    queued: ops.length,
    upserted: result.upsertedCount || 0,
    modified: result.modifiedCount || 0,
  };
}

module.exports = {
  fetchCloudinaryImages,
  fetchCloudinaryResources,
  inferMetadataFromPublicId,
  syncCloudinaryTemplates,
};
