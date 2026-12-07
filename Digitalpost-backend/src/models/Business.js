const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, default: '', trim: true, maxlength: 100 },
    businessName: { type: String, required: true, trim: true, maxlength: 160 },
    tagline: { type: String, default: '', trim: true, maxlength: 240 },
    category: { type: String, default: '', trim: true, maxlength: 100 },
    mobile: { type: String, default: '', trim: true, maxlength: 30 },
    whatsapp: { type: String, default: '', trim: true, maxlength: 30 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    website: { type: String, default: '', trim: true, maxlength: 500 },
    address: { type: String, default: '', trim: true, maxlength: 1000 },
    logo: { type: String, default: null },
    lightLogo: { type: String, default: null },
    darkLogo: { type: String, default: null },
    lightWatermark: { type: String, default: null },
    darkWatermark: { type: String, default: null },
    images: { type: mongoose.Schema.Types.Mixed, default: {} },
    social: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

businessSchema.index({ userId: 1, createdAt: -1 });

module.exports =
  mongoose.models.Business || mongoose.model('Business', businessSchema);
