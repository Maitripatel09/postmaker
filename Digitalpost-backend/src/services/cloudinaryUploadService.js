const crypto = require('node:crypto');

function getCloudinaryCredentials() {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are missing in backend .env.'
    );
    err.statusCode = 503;
    throw err;
  }

  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(params, apiSecret) {
  const sortedKeys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();
  const toSign = sortedKeys.map((k) => `${k}=${params[k]}`).join('&') + apiSecret;
  return crypto.createHash('sha1').update(toSign).digest('hex');
}

function deriveCloudinaryVideoThumbnail(videoUrl) {
  if (!videoUrl || typeof videoUrl !== 'string') {
    return '';
  }
  const clean = videoUrl.trim();
  if (clean.includes('/image/upload/f_mp4/')) {
    return clean
      .replace('/image/upload/f_mp4/', '/image/upload/f_jpg/')
      .replace(/\.(mp4|mov|m4v|webm|gif)(\?.*)?$/i, '.jpg');
  }
  if (!clean.includes('/video/upload/')) {
    return '';
  }
  // Insert so_0 transformation after /video/upload/ and convert extension to .jpg
  const withTransform = clean.includes('/video/upload/so_')
    ? clean
    : clean.replace('/video/upload/', '/video/upload/so_0/');
  return withTransform.replace(/\.(mp4|mov|m4v|webm)(\?.*)?$/i, '.jpg');
}

async function uploadMediaToCloudinary(
  fileInput,
  { resourceType = 'image', folder = 'digitalpost/ai', publicId } = {}
) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();

  const timestamp = Math.floor(Date.now() / 1000);
  const signParams = {
    folder,
    timestamp,
    ...(publicId ? { public_id: publicId } : {}),
  };

  const signature = signCloudinaryParams(signParams, apiSecret);

  const form = new FormData();
  if (Buffer.isBuffer(fileInput)) {
    const mime = resourceType === 'video' ? 'video/mp4' : 'image/png';
    const blob = new Blob([fileInput], { type: mime });
    form.append('file', blob, resourceType === 'video' ? 'ai-video.mp4' : 'ai-image.png');
  } else {
    form.append('file', String(fileInput));
  }

  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  if (publicId) {
    form.append('public_id', publicId);
  }
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/${encodeURIComponent(resourceType)}/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: form,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.secure_url) {
    const msg = data?.error?.message || `Cloudinary ${resourceType} upload failed (${response.status})`;
    const err = new Error(msg);
    err.statusCode = 502;
    throw err;
  }

  const secureUrl = data.secure_url;
  const thumbnailUrl =
    resourceType === 'video'
      ? deriveCloudinaryVideoThumbnail(secureUrl)
      : secureUrl;

  return {
    secureUrl,
    publicId: data.public_id,
    resourceType: data.resource_type || resourceType,
    thumbnailUrl,
    format: data.format,
    width: data.width,
    height: data.height,
    duration: data.duration,
  };
}

async function uploadImageToCloudinary(fileInput, options = {}) {
  return uploadMediaToCloudinary(fileInput, {
    folder: options.folder || 'digitalpost/ai-images',
    publicId: options.publicId,
    resourceType: 'image',
  });
}

async function uploadVideoToCloudinary(fileInput, options = {}) {
  return uploadMediaToCloudinary(fileInput, {
    folder: options.folder || 'digitalpost/ai-videos',
    publicId: options.publicId,
    resourceType: 'video',
  });
}

module.exports = {
  getCloudinaryCredentials,
  deriveCloudinaryVideoThumbnail,
  uploadMediaToCloudinary,
  uploadImageToCloudinary,
  uploadVideoToCloudinary,
};
/* global Buffer */

