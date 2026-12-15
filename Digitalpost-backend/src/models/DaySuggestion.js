const mongoose = require('mongoose');

const daySuggestionSchema = new mongoose.Schema({
  date: String,
  name: { type: String, required: true },
  category: String,
  description: String,
  submittedBy: String,
  state: String,
  status: { type: String, default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.models.DaySuggestion ||
  mongoose.model('DaySuggestion', daySuggestionSchema);
