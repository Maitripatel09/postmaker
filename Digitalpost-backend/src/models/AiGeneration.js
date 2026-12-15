const mongoose = require('mongoose');

const aiGenerationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    scope: {
      type: String,
      enum: ['user', 'admin_bulk'],
      default: 'user',
      index: true,
    },
    mode: {
      type: String,
      enum: ['text_to_image', 'text_to_video', 'image_to_video'],
      required: true,
      index: true,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: 120,
      index: true,
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'gu'],
      default: 'en',
      index: true,
    },
    sourceImageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    mediaType: {
      type: String,
      enum: ['image', 'video'],
      required: true,
    },
    mediaUrl: {
      type: String,
      trim: true,
      default: '',
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },
    watermarked: {
      type: Boolean,
      default: true,
    },
    provider: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['processing', 'completed', 'failed'],
      default: 'completed',
      index: true,
    },
    errorMessage: {
      type: String,
      trim: true,
      default: '',
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Template',
      default: null,
    },
  },
  { timestamps: true }
);

aiGenerationSchema.index({ userId: 1, createdAt: -1 });
aiGenerationSchema.index({ scope: 1, category: 1, mediaType: 1, createdAt: -1 });

module.exports =
  mongoose.models.AiGeneration ||
  mongoose.model('AiGeneration', aiGenerationSchema);
