const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '', trim: true, maxlength: 2000 },

  // CreateScreen માંથી આવતો ડેટા
  type: {
    type: String,
    enum: ['custom', 'photo', 'video', 'logo', 'i2v', 'card'],
    default: 'custom',
  },
  imageUrl: { type: String, default: '' },
  templateId: { type: String, default: '' },
  texts: { type: mongoose.Schema.Types.Mixed, default: [] },
  background: { type: String, default: '#FFFFFF' },
  frameId: { type: String, default: '' },
  frames: { type: mongoose.Schema.Types.Mixed, default: [] },
  watermark: { type: mongoose.Schema.Types.Mixed, default: null },
  stickers: { type: mongoose.Schema.Types.Mixed, default: [] },
  images: { type: mongoose.Schema.Types.Mixed, default: [] },
  audio: { type: mongoose.Schema.Types.Mixed, default: null },
  layers: { type: mongoose.Schema.Types.Mixed, default: [] },

  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'published',
  },
}, { timestamps: true });

postSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.Post || mongoose.model('Post', postSchema);