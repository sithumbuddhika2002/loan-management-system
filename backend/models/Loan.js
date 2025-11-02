const mongoose = require('mongoose');
const loanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  purpose: { type: String },
  status: { type: String, enum: ['pending', 'active', 'rejected', 'paid', 'default'], default: 'pending' },
  balance: { type: Number, default: function() { return this.amount; } },
  repaymentSchedule: [{ date: { type: Date, required: true }, amount: { type: Number, required: true } }],
  overdueNotified: { type: Boolean, default: false }
});
module.exports = mongoose.model('Loan', loanSchema);