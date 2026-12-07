const Template = require('../models/Template');

const EDITABLE_FIELDS = [
  'title',
  'category',
  'tags',
  'backgroundUrl',
  'defaultText',
  'translations',
  'recommendedTextColor',
  'defaultFontSize',
  'language',
  'mediaType',
  'isActive',
  'sortOrder',
];

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 500;
const MAX_IMPORT = 500;
const LANGUAGES = ['en', 'hi', 'gu'];
const MEDIA_TYPES = ['image', 'video'];
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

// ---------- helpers ----------

function isValidId(id) {
  return OBJECT_ID_REGEX.test(String(id));
}

// Stops user input like "(" or ".*" from being treated as regex syntax
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || DEFAULT_LIMIT, 1),
    MAX_LIMIT
  );
  return { page, limit, skip: (page - 1) * limit };
}

// Keep only allowed fields and normalise values
function cleanTemplate(body = {}) {
  const data = {};

  for (const field of EDITABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
  }

  for (const field of ['title', 'category', 'backgroundUrl', 'defaultText', 'recommendedTextColor']) {
    if (typeof data[field] === 'string') {
      data[field] = data[field].trim();
    }
  }

  if (Array.isArray(data.tags)) {
    data.tags = [
      ...new Set(
        data.tags
          .map((tag) => String(tag).trim().toLowerCase())
          .filter(Boolean)
      ),
    ];
  }

  return data;
}

function buildPublicFilter(query) {
  const filter = { isActive: true };

  if (query.category && query.category !== 'All') {
    filter.category = String(query.category).trim();
  }

  if (MEDIA_TYPES.includes(query.mediaType)) {
    filter.mediaType = query.mediaType;
  }

  if (LANGUAGES.includes(query.language)) {
    filter.language = { $in: ['all', query.language] };
  }

  if (query.search) {
    const term = String(query.search).trim().slice(0, 100);

    if (term) {
      const pattern = escapeRegex(term);
      filter.$or = [
        { title: { $regex: pattern, $options: 'i' } },
        { category: { $regex: pattern, $options: 'i' } },
        { tags: { $regex: pattern, $options: 'i' } },
      ];
    }
  }

  return filter;
}

function sendError(res, error, fallbackMessage) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ success: false, message: error.message });
  }

  console.error(fallbackMessage, error);
  return res.status(500).json({ success: false, message: fallbackMessage });
}

// ---------- public ----------

// GET /api/templates
// Query: page, limit (max 200), category, mediaType, language, search
exports.listTemplates = async (req, res) => {
  try {
    const filter = buildPublicFilter(req.query);
    const { page, limit, skip } = parsePagination(req.query);

    const [templates, total] = await Promise.all([
      Template.find(filter)
        .sort({ sortOrder: 1, createdAt: -1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Template.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: templates.length,
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      templates,
    });
  } catch (error) {
    return sendError(res, error, 'Could not load templates');
  }
};

// GET /api/templates/categories
exports.listCategories = async (req, res) => {
  try {
    const categories = await Template.distinct('category', { isActive: true });

    const sorted = categories
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      categories: ['All', ...sorted],
    });
  } catch (error) {
    return sendError(res, error, 'Could not load categories');
  }
};

// GET /api/templates/:id
exports.getTemplate = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid template ID' });
    }

    const template = await Template.findById(req.params.id).lean();

    if (!template || template.isActive === false) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }

    return res.status(200).json({ success: true, template });
  } catch (error) {
    return sendError(res, error, 'Could not load template');
  }
};

// ---------- admin (requireAdminKey runs before these) ----------

// POST /api/templates
exports.createTemplate = async (req, res) => {
  try {
    const data = cleanTemplate(req.body);

    if (!data.title || !data.category || !data.backgroundUrl) {
      return res.status(400).json({
        success: false,
        message: 'title, category and backgroundUrl are required',
      });
    }

    const template = await Template.create(data);

    return res.status(201).json({
      success: true,
      message: 'Template created successfully',
      template,
    });
  } catch (error) {
    return sendError(res, error, 'Could not create template');
  }
};

// PUT /api/templates/:id
exports.updateTemplate = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid template ID' });
    }

    const data = cleanTemplate(req.body);

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: `Send at least one editable field: ${EDITABLE_FIELDS.join(', ')}`,
      });
    }

    const template = await Template.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Template updated successfully',
      template,
    });
  } catch (error) {
    return sendError(res, error, 'Could not update template');
  }
};

// DELETE /api/templates/:id
exports.deleteTemplate = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid template ID' });
    }

    const template = await Template.findByIdAndDelete(req.params.id);

    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Template deleted successfully',
    });
  } catch (error) {
    return sendError(res, error, 'Could not delete template');
  }
};

// POST /api/templates/import   body: { "templates": [ ... ] }
exports.importTemplates = async (req, res) => {
  try {
    const items = req.body && req.body.templates;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'templates must be a non-empty array',
      });
    }

    if (items.length > MAX_IMPORT) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${MAX_IMPORT} templates can be imported at once`,
      });
    }

    const docs = items.map((item) => ({
      ...cleanTemplate(item),
      source: 'import',
    }));

    const invalidIndex = docs.findIndex(
      (doc) => !doc.title || !doc.category || !doc.backgroundUrl
    );

    if (invalidIndex !== -1) {
      return res.status(400).json({
        success: false,
        message: `Template at index ${invalidIndex} needs title, category and backgroundUrl`,
      });
    }

    const inserted = await Template.insertMany(docs, { ordered: true });

    return res.status(201).json({
      success: true,
      message: 'Templates imported successfully',
      count: inserted.length,
      ids: inserted.map((doc) => String(doc._id)),
    });
  } catch (error) {
    return sendError(res, error, 'Could not import templates');
  }
};

/**
 * GET /api/templates/for-today
 * Returns events and templates matching today's date (or requested date query).
 */
exports.getForToday = async (req, res) => {
  try {
    const { getTemplatesForDate } = require('../services/templateRotationService');
    const result = await getTemplatesForDate(req.query.date, req.query.language);
    return res.json(result);
  } catch (error) {
    return sendError(res, error, 'Failed to fetch templates for today');
  }
};

/**
 * GET /api/templates/upcoming-festivals?days=30
 * Returns upcoming festivals within the specified day window with templates attached.
 */
exports.getUpcomingFestivals = async (req, res) => {
  try {
    const { getUpcomingFestivalTemplates } = require('../services/templateRotationService');
    const days = parseInt(req.query.days, 10) || 30;
    const result = await getUpcomingFestivalTemplates(days, req.query.language);
    return res.json(result);
  } catch (error) {
    return sendError(res, error, 'Failed to fetch upcoming festivals');
  }
};

/**
 * POST /api/templates/regenerate-festival (Admin only)
 * Triggers template generator and dynamic sorting refresh.
 */
exports.regenerateFestivalTemplates = async (req, res) => {
  try {
    const { generateFestivalTemplates } = require('../services/festivalTemplateGenerator');
    const { refreshFestivalTemplateSortOrder } = require('../services/templateRotationService');

    const result = await generateFestivalTemplates(Template);
    await refreshFestivalTemplateSortOrder();

    return res.json({
      success: true,
      message: 'Festival templates regenerated successfully',
      ...result,
    });
  } catch (error) {
    return sendError(res, error, 'Failed to regenerate festival templates');
  }
};

/**
 * POST /api/templates/sync-cloudinary
 * Fetches images from Cloudinary and upserts missing templates into MongoDB.
 */
exports.syncCloudinary = async (req, res) => {
  try {
    const { syncCloudinaryTemplates } = require('../services/cloudinaryTemplateSyncService');
    const result = await syncCloudinaryTemplates(Template);
    return res.json({
      success: true,
      message: 'Cloudinary templates synced successfully',
      ...result,
    });
  } catch (error) {
    return sendError(res, error, 'Failed to sync Cloudinary templates');
  }
};
