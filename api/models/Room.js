const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  author: { type: String, required: true },
  studentId: { type: String, default: 'B24DCCNxxx' },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const bookingSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  date: { type: String, required: true },
  note: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const utilityCostsSchema = new mongoose.Schema(
  {
    electricPerKwh: { type: Number, default: 3800 },
    waterFee: { type: Number, default: 100000 },
    internetFee: { type: Number, default: 100000 },
    parkingFee: { type: Number, default: 0 },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ['phong_tro', 'o_ghep'], default: 'phong_tro' },
    area: { type: String, required: true },
    address: { type: String, required: true },
    price: { type: Number, required: true },
    distanceMeters: { type: Number, default: 500 },
    distanceToPTIT: { type: String, default: '500m' },
    utilityCosts: { type: utilityCostsSchema, default: () => ({}) },
    utilities: { type: String, default: '' },
    amenities: [{ type: String }],
    description: { type: String, default: '' },
    contactName: { type: String, required: true },
    contactZalo: { type: String, required: true },
    verificationLevel: {
      type: String,
      enum: ['student_verified', 'landlord_verified', 'unverified'],
      default: 'unverified',
    },
    verifiedByPTIT: { type: Boolean, default: false },
    status: { type: String, enum: ['available', 'rented'], default: 'available' },
    reportsCount: { type: Number, default: 0 },
    bookings: [bookingSchema],
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.models.Room || mongoose.model('Room', roomSchema);
