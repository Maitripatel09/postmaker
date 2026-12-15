const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
  policyId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  shortTitle: String,
  description: String,
  icon: String,
  version: { type: Number, default: 1 },
  effectiveDate: String,
  lastUpdatedBy: String,
  sections: { type: Array, default: [] },
}, { timestamps: true });

module.exports = mongoose.models.Policy || mongoose.model('Policy', policySchema);
