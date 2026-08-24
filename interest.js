// models/interest.js
const mongoose = require('mongoose');

const interestSchema = new mongoose.Schema(
  {
    // machine-stable identifier (unique, lowercase)
    code: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 40,
      unique: true,
    },
    // UI label (can change without breaking code)
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    description: { type: String, trim: true, maxlength: 300 },
    isActive: { type: Boolean, default: true },

    createdOn: { type: Date, default: Date.now },
    updatedOn: { type: Date, default: Date.now },
  },
  { collection: 'mstr_Interests' } // ✅ master data collection
);

interestSchema.index({ name: 1 });

interestSchema.pre('save', function (next) {
  this.updatedOn = Date.now();
  next();
});

module.exports = mongoose.model('Interest', interestSchema);
