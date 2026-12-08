const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    role: { type: String, enum: ['student', 'landlord'], default: 'student' },
    studentId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
