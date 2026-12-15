const {
  uploadImageToCloudinary,
  uploadVideoToCloudinary,
} = require('./cloudinaryUploadService');

const LANGUAGE_GUIDANCE = {
  en: 'English visual poster aesthetic, crisp balanced composition',
  hi: 'Indian cultural aesthetic suited for Hindi audience greetings',
  gu: 'Vibrant Indian and Gujarati cultural aesthetic suited for regional audience greetings',
};

function createServiceError(message, statusCode = 500) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getAiCapabilities() {
  const replicateKey = String(process.env.REPLICATE_API_TOKEN || '').trim();
  const geminiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = String(process.env.OPENAI_API_KEY || '').trim();

  const imageProvider = String(
    process.env.AI_IMAGE_PROVIDER ||
      (replicateKey ? 'replicate' : geminiKey ? 'gemini' : openaiKey ? 'openai' : '')
  )
    .trim()
    .toLowerCase();

  const imageApiKey = String(
    process.env.AI_IMAGE_API_KEY ||
      (imageProvider === 'replicate'
        ? replicateKey
        : imageProvider === 'gemini'
          ? geminiKey
          : imageProvider === 'openai'
            ? openaiKey
            : replicateKey || geminiKey || openaiKey)
  ).trim();

  const videoProvider = String(
    process.env.AI_VIDEO_PROVIDER || (replicateKey ? 'replicate' : '')
  )
    .trim()
    .toLowerCase();

  const videoApiKey = String(
    process.env.AI_VIDEO_API_KEY ||
      (videoProvider === 'replicate' ? replicateKey : replicateKey)
  ).trim();

  const cloudinaryConfigured = Boolean(
    String(process.env.CLOUDINARY_CLOUD_NAME || '').trim() &&
      String(process.env.CLOUDINARY_API_KEY || '').trim() &&
      String(process.env.CLOUDINARY_API_SECRET || '').trim()
  );

  return {
    textToImage: Boolean(imageProvider && imageApiKey),
    textToVideo: Boolean(videoProvider && videoApiKey),
    imageToVideo: Boolean(videoProvider && videoApiKey),
    cloudinaryConfigured,
    imageProvider: imageProvider || null,
    videoProvider: videoProvider || null,
  };
}

function buildEnhancedPrompt({ prompt, category, language = 'en', mode = 'text_to_image' }) {
  const cleanPrompt = String(prompt || '').trim();
  const cleanCategory = String(category || '').trim();
  const langHint = LANGUAGE_GUIDANCE[language] || LANGUAGE_GUIDANCE.en;
  const parts = [cleanPrompt];

  if (cleanCategory && cleanCategory.toLowerCase() !== 'general') {
    parts.push(`Theme category: ${cleanCategory}`);
  }
  parts.push(langHint);
  if (mode === 'text_to_image') {
    parts.push('high quality graphic poster design, vibrant lighting, clean background');
  } else {
    parts.push('smooth cinematic motion, crisp lighting, social media vertical/square ready');
  }

  return parts.filter(Boolean).join('. ');
}

async function pollReplicatePrediction(predictionUrl, apiToken, timeoutMs = 180000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    await new Promise((r) => setTimeout(r, 2500));
    const res = await fetch(predictionUrl, {
      headers: { Authorization: `Bearer ${apiToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw createServiceError(data?.detail || 'Replicate polling error', 502);
    }
    if (data.status === 'succeeded') {
      return data.output;
    }
    if (data.status === 'failed' || data.status === 'canceled') {
      throw createServiceError(data.error || `AI generation ${data.status}`, 502);
    }
  }
  throw createServiceError('AI generation timed out waiting for provider.', 504);
}

async function runReplicateModel(modelPath, input, apiToken) {
  const isVersionHash = modelPath.includes(':');
  const url = isVersionHash
    ? 'https://api.replicate.com/v1/predictions'
    : `https://api.replicate.com/v1/models/${modelPath}/predictions`;

  const body = isVersionHash
    ? { version: modelPath.split(':')[1], input }
    : { input };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw createServiceError(
      data?.detail || `Replicate API request failed (${res.status})`,
      502
    );
  }

  let output = data.output;
  if (data.status !== 'succeeded') {
    const getUrl = data?.urls?.get;
    if (!getUrl) {
      throw createServiceError('Replicate prediction missing polling URL.', 502);
    }
    output = await pollReplicatePrediction(getUrl, apiToken);
  }

  const firstOutput = Array.isArray(output) ? output[0] : output;
  if (!firstOutput || typeof firstOutput !== 'string') {
    throw createServiceError('AI provider returned no media URL.', 502);
  }
  return firstOutput;
}

async function generateWithGeminiImage(prompt, apiKey) {
  const model = process.env.AI_IMAGE_MODEL || 'imagen-3.0-generate-002';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:predict?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio: '1:1' },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw createServiceError(
      data?.error?.message || `Gemini Imagen failed (${res.status})`,
      502
    );
  }

  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw createServiceError('Gemini Imagen returned no image bytes.', 502);
  }
  return Buffer.from(b64, 'base64');
}

async function generateWithOpenAiImage(prompt, apiKey) {
  const model = process.env.AI_IMAGE_MODEL || 'gpt-image-1';
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      prompt,
      size: '1024x1024',
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw createServiceError(
      data?.error?.message || `OpenAI image generation failed (${res.status})`,
      502
    );
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (b64) {
    return Buffer.from(b64, 'base64');
  }
  const url = data?.data?.[0]?.url;
  if (url) {
    return url;
  }
  throw createServiceError('OpenAI returned no image payload.', 502);
}

async function generateTextToImage({ prompt, category = 'General', language = 'en' }) {
  const caps = getAiCapabilities();
  if (!caps.textToImage) {
    throw createServiceError(
      'AI Image provider is not configured. Set AI_IMAGE_PROVIDER and AI_IMAGE_API_KEY (or REPLICATE_API_TOKEN / GEMINI_API_KEY / OPENAI_API_KEY) in backend .env.',
      503
    );
  }

  const imageKey = String(
    process.env.AI_IMAGE_API_KEY ||
      process.env.REPLICATE_API_TOKEN ||
      process.env.GEMINI_API_KEY ||
      process.env.OPENAI_API_KEY
  ).trim();

  const enhancedPrompt = buildEnhancedPrompt({
    prompt,
    category,
    language,
    mode: 'text_to_image',
  });

  let rawOutput;
  if (caps.imageProvider === 'gemini') {
    rawOutput = await generateWithGeminiImage(enhancedPrompt, imageKey);
  } else if (caps.imageProvider === 'openai') {
    rawOutput = await generateWithOpenAiImage(enhancedPrompt, imageKey);
  } else {
    const model = process.env.AI_IMAGE_MODEL || 'black-forest-labs/flux-schnell';
    rawOutput = await runReplicateModel(
      model,
      { prompt: enhancedPrompt, aspect_ratio: '1:1' },
      imageKey
    );
  }

  const uploaded = await uploadImageToCloudinary(rawOutput, {
    folder: 'digitalpost/ai-images',
  });

  return {
    provider: caps.imageProvider,
    mediaType: 'image',
    mediaUrl: uploaded.secureUrl,
    thumbnailUrl: uploaded.thumbnailUrl,
    publicId: uploaded.publicId,
  };
}

async function generateTextToVideo({ prompt, category = 'General', language = 'en' }) {
  const caps = getAiCapabilities();
  if (!caps.textToVideo) {
    throw createServiceError(
      'AI Video provider is not configured. Set AI_VIDEO_PROVIDER and AI_VIDEO_API_KEY (or REPLICATE_API_TOKEN) in backend .env.',
      503
    );
  }

  const videoKey = String(
    process.env.AI_VIDEO_API_KEY || process.env.REPLICATE_API_TOKEN
  ).trim();

  const enhancedPrompt = buildEnhancedPrompt({
    prompt,
    category,
    language,
    mode: 'text_to_video',
  });

  const model = process.env.AI_VIDEO_MODEL || 'minimax/video-01';
  const rawVideoUrl = await runReplicateModel(
    model,
    { prompt: enhancedPrompt },
    videoKey
  );

  const uploaded = await uploadVideoToCloudinary(rawVideoUrl, {
    folder: 'digitalpost/ai-videos',
  });

  return {
    provider: caps.videoProvider,
    mediaType: 'video',
    mediaUrl: uploaded.secureUrl,
    thumbnailUrl: uploaded.thumbnailUrl,
    publicId: uploaded.publicId,
  };
}

async function generateImageToVideo({
  prompt,
  imageInput,
  category = 'General',
  language = 'en',
}) {
  const caps = getAiCapabilities();
  if (!caps.imageToVideo) {
    throw createServiceError(
      'AI Image-to-Video provider is not configured. Set AI_VIDEO_PROVIDER and AI_VIDEO_API_KEY (or REPLICATE_API_TOKEN) in backend .env.',
      503
    );
  }

  if (!imageInput || typeof imageInput !== 'string') {
    throw createServiceError('Source image is required for Image-to-Video.', 400);
  }

  const uploadedSource = await uploadImageToCloudinary(imageInput, {
    folder: 'digitalpost/ai-i2v-sources',
  });

  const videoKey = String(
    process.env.AI_VIDEO_API_KEY || process.env.REPLICATE_API_TOKEN
  ).trim();

  const enhancedPrompt = buildEnhancedPrompt({
    prompt: prompt || `Subtle animated motion for ${category}`,
    category,
    language,
    mode: 'image_to_video',
  });

  const model =
    process.env.AI_I2V_MODEL ||
    process.env.AI_VIDEO_MODEL ||
    'minimax/video-01';

  const rawVideoUrl = await runReplicateModel(
    model,
    {
      prompt: enhancedPrompt,
      first_frame_image: uploadedSource.secureUrl,
      image: uploadedSource.secureUrl,
    },
    videoKey
  );

  const uploadedVideo = await uploadVideoToCloudinary(rawVideoUrl, {
    folder: 'digitalpost/ai-videos',
  });

  return {
    provider: caps.videoProvider,
    mediaType: 'video',
    sourceImageUrl: uploadedSource.secureUrl,
    mediaUrl: uploadedVideo.secureUrl,
    thumbnailUrl: uploadedVideo.thumbnailUrl || uploadedSource.secureUrl,
    publicId: uploadedVideo.publicId,
  };
}

module.exports = {
  getAiCapabilities,
  buildEnhancedPrompt,
  generateTextToImage,
  generateTextToVideo,
  generateImageToVideo,
};
/* global Buffer */

