const AiGeneration = require('../models/AiGeneration');
const Template = require('../models/Template');
const { resolveUserFromRequest, isUserSubscribed } = require('./userController');
const {
  getAiCapabilities,
  generateTextToImage,
  generateTextToVideo,
  generateImageToVideo,
} = require('../services/aiGenerationService');

const ALLOWED_LANGUAGES = new Set(['en', 'hi', 'gu']);

function normalizeLanguage(language) {
  const code = String(language || 'en').trim().toLowerCase();
  return ALLOWED_LANGUAGES.has(code) ? code : 'en';
}

function normalizePrompt(prompt) {
  return String(prompt || '').trim().slice(0, 800);
}

async function resolveAuthenticatedUser(req, res) {
  const resolved = await resolveUserFromRequest(req);
  if (!resolved.user) {
    res.status(resolved.status || 401).json({
      success: false,
      message: resolved.message || 'Authentication required',
    });
    return null;
  }
  return resolved.user;
}

function sendAiError(res, error, fallbackMessage) {
  const status = Number(error?.statusCode || error?.status) || 500;
  if (status < 500) {
    return res.status(status).json({
      success: false,
      code: error?.code || 'AI_ERROR',
      message: error.message || fallbackMessage,
    });
  }
  console.error(fallbackMessage, error);
  return res.status(status).json({
    success: false,
    code: error?.code || 'AI_GENERATION_FAILED',
    message: error?.message || fallbackMessage,
  });
}

// GET /api/ai/capabilities
exports.getCapabilities = async (_req, res) => {
  return res.status(200).json({
    success: true,
    capabilities: getAiCapabilities(),
  });
};

// POST /api/ai/text-to-image
exports.createTextToImage = async (req, res) => {
  const user = await resolveAuthenticatedUser(req, res);
  if (!user) return;

  const prompt = normalizePrompt(req.body?.prompt);
  if (!prompt) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a text prompt for image generation.',
    });
  }

  const category = String(req.body?.category || 'Motivational Thoughts').trim();
  const language = normalizeLanguage(req.body?.language);
  const saveToTemplates = Boolean(req.body?.saveToTemplates);
  const watermarked = !isUserSubscribed(user);

  let record;
  try {
    record = await AiGeneration.create({
      userId: user._id,
      scope: 'user',
      mode: 'text_to_image',
      prompt,
      category,
      language,
      mediaType: 'image',
      watermarked,
      status: 'pending',
    });

    const result = await generateTextToImage({ prompt, category, language });
    record.mediaUrl = result.mediaUrl;
    record.thumbnailUrl = result.thumbnailUrl || result.mediaUrl;
    record.provider = result.provider || '';
    record.status = 'completed';

    if (saveToTemplates) {
      const tpl = await Template.create({
        title: prompt.slice(0, 80),
        category,
        tags: [category.toLowerCase(), language, 'ai-generated'],
        backgroundUrl: result.mediaUrl,
        thumbnailUrl: result.thumbnailUrl || result.mediaUrl,
        defaultText: prompt.slice(0, 120),
        language,
        mediaType: 'image',
        source: 'ai',
        isActive: true,
      });
      record.templateId = tpl._id;
    }

    await record.save();
    return res.status(201).json({
      success: true,
      generation: record,
      watermarked,
    });
  } catch (error) {
    if (record) {
      record.status = 'failed';
      record.errorMessage = String(error?.message || 'Generation failed').slice(0, 500);
      await record.save().catch(() => {});
    }
    return sendAiError(res, error, 'Could not generate AI image');
  }
};

// POST /api/ai/text-to-video
exports.createTextToVideo = async (req, res) => {
  const user = await resolveAuthenticatedUser(req, res);
  if (!user) return;

  const prompt = normalizePrompt(req.body?.prompt);
  if (!prompt) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a text prompt for video generation.',
    });
  }

  const category = String(req.body?.category || 'Motivational Thoughts').trim();
  const language = normalizeLanguage(req.body?.language);
  const saveToTemplates = Boolean(req.body?.saveToTemplates);
  const watermarked = !isUserSubscribed(user);

  let record;
  try {
    record = await AiGeneration.create({
      userId: user._id,
      scope: 'user',
      mode: 'text_to_video',
      prompt,
      category,
      language,
      mediaType: 'video',
      watermarked,
      status: 'pending',
    });

    const result = await generateTextToVideo({ prompt, category, language });
    record.mediaUrl = result.mediaUrl;
    record.thumbnailUrl = result.thumbnailUrl || '';
    record.provider = result.provider || '';
    record.status = 'completed';

    if (saveToTemplates) {
      const tpl = await Template.create({
        title: prompt.slice(0, 80),
        category,
        tags: [category.toLowerCase(), language, 'ai-video'],
        backgroundUrl: result.mediaUrl,
        thumbnailUrl: result.thumbnailUrl || '',
        defaultText: prompt.slice(0, 120),
        language,
        mediaType: 'video',
        source: 'ai',
        isActive: true,
      });
      record.templateId = tpl._id;
    }

    await record.save();
    return res.status(201).json({
      success: true,
      generation: record,
      watermarked,
    });
  } catch (error) {
    if (record) {
      record.status = 'failed';
      record.errorMessage = String(error?.message || 'Video generation failed').slice(0, 500);
      await record.save().catch(() => {});
    }
    return sendAiError(res, error, 'Could not generate AI video');
  }
};

// POST /api/ai/image-to-video
exports.createImageToVideo = async (req, res) => {
  const user = await resolveAuthenticatedUser(req, res);
  if (!user) return;

  const imageInput = String(req.body?.imageUrl || req.body?.imageBase64 || '').trim();
  if (!imageInput) {
    return res.status(400).json({
      success: false,
      message: 'Please provide an image URL or upload an image for Image-to-Video.',
    });
  }

  const prompt = normalizePrompt(req.body?.prompt || 'Smooth cinematic motion and subtle glow');
  const category = String(req.body?.category || 'Motivational Thoughts').trim();
  const language = normalizeLanguage(req.body?.language);
  const saveToTemplates = Boolean(req.body?.saveToTemplates);
  const watermarked = !isUserSubscribed(user);

  let record;
  try {
    record = await AiGeneration.create({
      userId: user._id,
      scope: 'user',
      mode: 'image_to_video',
      prompt,
      category,
      language,
      sourceImageUrl: imageInput.startsWith('http') ? imageInput : '',
      mediaType: 'video',
      watermarked,
      status: 'pending',
    });

    const result = await generateImageToVideo({
      prompt,
      imageInput,
      category,
      language,
    });
    record.mediaUrl = result.mediaUrl;
    record.thumbnailUrl = result.thumbnailUrl || '';
    record.sourceImageUrl = result.sourceImageUrl || record.sourceImageUrl;
    record.provider = result.provider || '';
    record.status = 'completed';

    if (saveToTemplates) {
      const tpl = await Template.create({
        title: prompt.slice(0, 80),
        category,
        tags: [category.toLowerCase(), language, 'ai-i2v'],
        backgroundUrl: result.mediaUrl,
        thumbnailUrl: result.thumbnailUrl || result.sourceImageUrl || '',
        defaultText: prompt.slice(0, 120),
        language,
        mediaType: 'video',
        source: 'ai',
        isActive: true,
      });
      record.templateId = tpl._id;
    }

    await record.save();
    return res.status(201).json({
      success: true,
      generation: record,
      watermarked,
    });
  } catch (error) {
    if (record) {
      record.status = 'failed';
      record.errorMessage = String(error?.message || 'Image-to-Video generation failed').slice(0, 500);
      await record.save().catch(() => {});
    }
    return sendAiError(res, error, 'Could not convert image to video');
  }
};

// GET /api/ai/history
exports.getHistory = async (req, res) => {
  const user = await resolveAuthenticatedUser(req, res);
  if (!user) return;

  try {
    const page = Math.max(parseInt(req.query?.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const filter = { userId: user._id };
    if (req.query?.mode) {
      filter.mode = String(req.query.mode).trim();
    }
    if (req.query?.mediaType) {
      filter.mediaType = String(req.query.mediaType).trim();
    }

    const [items, total] = await Promise.all([
      AiGeneration.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AiGeneration.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return sendAiError(res, error, 'Could not load AI generation history');
  }
};

// DELETE /api/ai/history/:id
exports.deleteHistoryItem = async (req, res) => {
  const user = await resolveAuthenticatedUser(req, res);
  if (!user) return;

  try {
    const deleted = await AiGeneration.findOneAndDelete({
      _id: req.params.id,
      userId: user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Generation record not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Deleted generation history item',
    });
  } catch (error) {
    return sendAiError(res, error, 'Could not delete AI generation history item');
  }
};

// POST /api/ai/admin/bulk-generate (x-template-admin-key required)
exports.adminBulkGenerate = async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0 || items.length > 25) {
    return res.status(400).json({
      success: false,
      message: 'Provide between 1 and 25 items in body.items',
    });
  }

  const createdTemplates = [];
  const errors = [];

  for (let i = 0; i < items.length; i += 1) {
    const raw = items[i] || {};
    const mode = String(raw.mode || 'text_to_image').trim();
    const prompt = normalizePrompt(raw.prompt);
    const category = String(raw.category || 'Motivational Thoughts').trim();
    const subCategory = String(raw.subCategory || '').trim();
    const language = normalizeLanguage(raw.language);
    const title = String(raw.title || prompt).trim().slice(0, 100);
    const tags = Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
      : [category.toLowerCase(), language, 'ai-generated'];

    if (!prompt && mode !== 'image_to_video') {
      errors.push({ index: i, message: 'Missing prompt' });
      continue;
    }

    try {
      let generated;
      if (mode === 'text_to_video') {
        generated = await generateTextToVideo({ prompt, category, language });
      } else if (mode === 'image_to_video') {
        const imageInput = String(raw.imageUrl || raw.imageBase64 || '').trim();
        generated = await generateImageToVideo({ prompt, imageInput, category, language });
      } else {
        generated = await generateTextToImage({ prompt, category, language });
      }

      const tpl = await Template.create({
        title: title || category,
        category,
        subCategory,
        tags,
        backgroundUrl: generated.mediaUrl,
        thumbnailUrl: generated.thumbnailUrl || generated.mediaUrl,
        defaultText: String(raw.defaultText || prompt).slice(0, 140),
        translations: raw.translations || {},
        language,
        mediaType: generated.mediaType || (mode === 'text_to_image' ? 'image' : 'video'),
        source: 'ai',
        isActive: true,
        sortOrder: Number.isFinite(raw.sortOrder) ? raw.sortOrder : 0,
      });

      await AiGeneration.create({
        scope: 'admin_bulk',
        mode,
        prompt: prompt || title,
        category,
        language,
        sourceImageUrl: generated.sourceImageUrl || '',
        mediaType: tpl.mediaType,
        mediaUrl: tpl.backgroundUrl,
        thumbnailUrl: tpl.thumbnailUrl,
        watermarked: false,
        provider: generated.provider || '',
        status: 'completed',
        templateId: tpl._id,
      });

      createdTemplates.push(tpl);
    } catch (error) {
      errors.push({
        index: i,
        category,
        mode,
        message: error?.message || 'Bulk generation failed',
      });
      if (
        (error?.statusCode === 503 || error?.status === 503) &&
        createdTemplates.length === 0 &&
        i === 0
      ) {
        return sendAiError(res, error, 'AI provider is not configured');
      }
    }
  }

  return res.status(200).json({
    success: true,
    createdCount: createdTemplates.length,
    errorCount: errors.length,
    templates: createdTemplates,
    errors,
  });
};
