const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true, index: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['dien', 'nuoc', 'internet', 'rac', 'khac'],
      default: 'dien',
    },
    totalAmount: { type: Number, required: true },
    meterOld: { type: Number, default: null },
    meterNew: { type: Number, default: null },
    unitPrice: { type: Number, default: null },
    paidBy: { type: String, required: true },
    participants: [{ type: String, required: true }],
    settledBy: [{ type: String }],
    month: { type: String, default: '12/2026' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
