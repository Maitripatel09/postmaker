const { Buffer } = require('node:buffer');
const STARTER_TEMPLATES = require('../data/starterTemplates');

const IGNORED_PUBLIC_IDS = new Set([
  'sample',
  'main-sample',
  'cld-sample',
  'cld-sample-2',
  'cld-sample-3',
  'cld-sample-4',
  'cld-sample-5',
]);

function inferMetadataFromPublicId(publicId) {
  const cleanId = String(publicId || '').split('/').pop() || 'template';
  const lower = cleanId.toLowerCase();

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
 * Fetches all image resources from Cloudinary using env credentials.
 */
async function fetchCloudinaryImages() {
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
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image?max_results=500` +
      (nextCursor ? `&next_cursor=${encodeURIComponent(nextCursor)}` : '');

    const response = await fetch(url, {
      headers: { Authorization: `Basic ${auth}` },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Cloudinary API error (${response.status}): ${text}`);
    }

    const data = await response.json();
    if (Array.isArray(data.resources)) {
      resources.push(...data.resources);
    }
    nextCursor = data.next_cursor || null;
  } while (nextCursor);

  return resources;
}

/**
 * Syncs Cloudinary images into the Template collection without duplicating starter templates.
 */
async function syncCloudinaryTemplates(TemplateModel) {
  const resources = await fetchCloudinaryImages();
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

    const safeSlug = res.public_id.replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase();
    const catalogKey = `cloudinary_${safeSlug}`;
    const meta = inferMetadataFromPublicId(res.public_id);

    const templateDoc = {
      catalogKey,
      title: meta.title,
      category: meta.category,
      tags: meta.tags,
      backgroundUrl: res.secure_url,
      defaultText: meta.defaultText,
      recommendedTextColor: '#FFFFFF',
      defaultFontSize: 30,
      language: 'all',
      mediaType: 'image',
      isActive: true,
      sortOrder: sortIndex++,
      source: 'import',
      translations: {
        en: {
          title: meta.title,
          defaultText: meta.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
        hi: {
          title: meta.title,
          defaultText: meta.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
        gu: {
          title: meta.title,
          defaultText: meta.defaultText,
          backgroundUrl: res.secure_url,
          recommendedTextColor: '#FFFFFF',
        },
      },
    };

    ops.push({
      updateOne: {
        filter: { catalogKey },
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
  syncCloudinaryTemplates,
};
