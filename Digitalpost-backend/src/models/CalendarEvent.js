
const mongoose = require('mongoose');

const calendarEventSchema = new mongoose.Schema(
  {
    eventKey: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    gujaratiName: { type: String, default: '' },
    hindiName: { type: String, default: '' },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    year: { type: Number, required: true, index: true },
    category: {
      type: String,
      enum: [
        'Festival',
        'National Day',
        'International Day',
        'Birth Anniversary',
        'Religious Day',
        'Government Holiday',
        'Other'
      ],
      default: 'Other',
      index: true
    },
    religion: { type: String, default: '' },
    states: { type: [String], default: ['All India'], index: true },
    description: { type: String, default: '' },
    source: { type: String, default: '' },
    sourceUrl: { type: String, default: '' },
    attribution: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

calendarEventSchema.index({ date: 1, active: 1 });
calendarEventSchema.index({ year: 1, date: 1 });

module.exports = mongoose.model('CalendarEvent', calendarEventSchema);
