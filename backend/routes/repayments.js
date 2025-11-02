const express = require('express');
const jwt = require('jsonwebtoken');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const Notification = require('../models/Notification');

const router = express.Router();

// Middleware to verify token
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  jwt.verify(token.split(' ')[1], process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

// Make a repayment (customer)
router.post('/:id/repay', verifyToken, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Access denied' });
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan || loan.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Loan not found or unauthorized' });
    }
    if (loan.status !== 'active') {
      return res.status(400).json({ error: 'Loan not active' });
    }
    const { amount } = req.body;
    if (!amount || amount <= 0 || amount > loan.balance) {
      return res.status(400).json({ error: 'Invalid repayment amount' });
    }

    // Update loan balance
    loan.balance -= amount;
    if (loan.balance === 0) {
      loan.status = 'paid';
    }
    await loan.save();

    // Create repayment record
    const repayment = new Repayment({ loanId: loan._id, amount, status: 'completed' });
    await repayment.save();

    // Notify admins
    const io = req.app.get('io');
    const user = await User.findById(req.user.id);
    const admins = await User.find({ role: 'admin' });
    for (const admin of admins) {
      const notif = new Notification({
        userId: admin._id,
        message: `Repayment of Rs ${amount.toFixed(2)} on loan ${loan._id} by ${user.username}`
      });
      await notif.save();
      io.to(`user:${admin._id}`).emit('notification', notif.toObject());
    }

    // Notify customer
    const userNotif = new Notification({
      userId: req.user.id,
      message: `You made a repayment of Rs ${amount.toFixed(2)} on loan ${loan._id}. New balance: Rs ${loan.balance.toFixed(2)}`
    });
    await userNotif.save();
    io.to(`user:${req.user.id}`).emit('notification', userNotif.toObject());

    res.json({ message: 'Repayment successful', balance: loan.balance, repayment });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all repayments (admin only)
router.get('/', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  try {
    const repayments = await Repayment.find()
      .populate('loanId')
      .populate('loanId.userId', 'username')
      .sort({ date: -1 });
    res.json(repayments);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get repayment history for a loan (admin or loan owner)
router.get('/:id/history', verifyToken, async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ error: 'Loan not found' });
    if (req.user.role !== 'admin' && loan.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const repayments = await Repayment.find({ loanId: req.params.id })
      .populate('loanId.userId', 'username')
      .sort({ date: -1 });
    res.json(repayments);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;