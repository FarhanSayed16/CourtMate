const mongoose = require('mongoose');

const courtSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    sport: {
      type: String,
      required: true,
      enum: ['Badminton', 'Tennis', 'Football', 'Cricket', 'Basketball', 'Table Tennis', 'Squash', 'Other']
    },
    venueName: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    amenities: { type: [String], default: [] },
    image: { type: String, trim: true },
    pricePerHour: { type: Number, required: true, min: 0 },
    openTime: { type: String, default: '06:00' },
    closeTime: { type: String, default: '22:00' },
    slotDuration: { type: Number, enum: [30, 60, 90, 120], default: 60 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

courtSchema.index({ sport: 1, city: 1, isActive: 1 });

module.exports = mongoose.model('Court', courtSchema);
