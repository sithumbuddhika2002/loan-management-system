const express = require('express');
const jwt = require('jsonwebtoken');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const PDFDocument = require('pdfkit');
const { createObjectCsvWriter } = require('csv-writer');

const router = express.Router();

/* --------------------------------------------------------
   🔐 Verify JWT Middleware
--------------------------------------------------------- */
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  jwt.verify(token.split(' ')[1], process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

/* --------------------------------------------------------
   🧾 Apply for Loan (Customer)
--------------------------------------------------------- */
router.post('/apply', verifyToken, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Access denied' });
  try {
    const { amount, purpose, dueDate } = req.body;
    if (!amount || amount < 100 || amount > 1000000)
      return res.status(400).json({ error: 'Invalid amount. Must be between 100 and 1000000.' });
    if (!dueDate) return res.status(400).json({ error: 'Due date is required.' });

    const parsedDueDate = new Date(dueDate);
    if (isNaN(parsedDueDate.getTime()) || parsedDueDate <= new Date())
      return res.status(400).json({ error: 'Due date must be a future date.' });

    const repaymentSchedule = [{ date: parsedDueDate, amount }];
    const loan = new Loan({ userId: req.user.id, amount, purpose, repaymentSchedule });
    await loan.save();

    const io = req.app.get('io');
    const user = await User.findById(req.user.id);
    const admins = await User.find({ role: 'admin' });

    for (const admin of admins) {
      const notif = new Notification({
        userId: admin._id,
        message: `📢 New loan application from ${user.username} for Rs ${amount} - Purpose: ${purpose}, Due: ${parsedDueDate.toLocaleDateString()}`,
      });
      await notif.save();
      io.to(`user:${admin._id}`).emit('notification', notif.toObject());
    }

    res.status(201).json(loan);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* --------------------------------------------------------
   💼 Get Loans
--------------------------------------------------------- */
router.get('/my-loans', verifyToken, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Access denied' });
  const loans = await Loan.find({ userId: req.user.id }).populate('userId', 'username email');
  res.json(
    loans.map(l => ({
      ...l.toObject(),
      overdue: l.repaymentSchedule.some(s => s.date < new Date() && l.balance > 0),
    }))
  );
});

router.get('/', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const loans = await Loan.find().populate('userId', 'username email');
  res.json(
    loans.map(l => ({
      ...l.toObject(),
      overdue: l.repaymentSchedule.some(s => s.date < new Date() && l.balance > 0),
    }))
  );
});

/* --------------------------------------------------------
   🔍 Get Single Loan (Customer for their own, Admin for any)
--------------------------------------------------------- */
router.get('/:id', verifyToken, async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('userId', 'username email');
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  if (req.user.role === 'customer' && loan.userId._id.toString() !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json({
    ...loan.toObject(),
    overdue: loan.repaymentSchedule.some(s => s.date < new Date() && loan.balance > 0),
  });
});

/* --------------------------------------------------------
   ✅ Approve / ❌ Reject Loan
--------------------------------------------------------- */
router.put('/:id/approve', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const loan = await Loan.findById(req.params.id).populate('userId', 'username');
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  loan.status = 'active';
  await loan.save();

  const io = req.app.get('io');
  const notif = new Notification({
    userId: loan.userId._id,
    message: `✅ Your loan for Rs ${loan.amount} has been approved.`,
  });
  await notif.save();
  io.to(`user:${loan.userId._id}`).emit('notification', notif.toObject());
  res.json(loan);
});

router.put('/:id/reject', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const loan = await Loan.findById(req.params.id).populate('userId', 'username');
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  loan.status = 'rejected';
  await loan.save();

  const io = req.app.get('io');
  const notif = new Notification({
    userId: loan.userId._id,
    message: `❌ Your loan for Rs ${loan.amount} has been rejected.`,
  });
  await notif.save();
  io.to(`user:${loan.userId._id}`).emit('notification', notif.toObject());
  res.json(loan);
});

/* --------------------------------------------------------
   🚨 Mark Loan as Default (Admin)
--------------------------------------------------------- */
router.put('/:id/default', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const loan = await Loan.findById(req.params.id).populate('userId', 'username');
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  loan.status = 'default';
  await loan.save();

  const io = req.app.get('io');
  const notif = new Notification({
    userId: loan.userId._id,
    message: `🚨 Your loan for Rs ${loan.amount} has been marked as default.`,
  });
  await notif.save();
  io.to(`user:${loan.userId._id}`).emit('notification', notif.toObject());
  res.json(loan);
});

/* --------------------------------------------------------
   📄 Generate Warning Letter (PDF)
--------------------------------------------------------- */
router.get('/:id/warning', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const loan = await Loan.findById(req.params.id).populate('userId', 'username email');
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=warning-${loan._id}.pdf`);
  doc.pipe(res);

  const primary = '#15803d';
  const sub = '#4b5563';
  const line = '#e5e7eb';
  const text = '#1f2937';

  // Header Bar
  doc.rect(0, 0, 595.28, 90).fill(primary);
  doc.fillColor('white').font('Helvetica-Bold').fontSize(22).text('Warning Letter', 50, 35);
  doc.fontSize(10).text(`Date: ${new Date().toLocaleDateString()}`, 450, 35, { align: 'right' });
  doc.fontSize(10).text(`Loan ID: ${loan._id}`, 450, 50, { align: 'right' });

  // Borrower Info
  doc.fillColor(text).font('Helvetica-Bold').fontSize(13).text('Customer Details', 50, 120);
  doc.font('Helvetica').fontSize(11).fillColor(sub)
    .text(`Name: ${loan.userId.username}`, 50, 140)
    .text(`Email: ${loan.userId.email}`, 50, 155)
    .moveDown(1);

  // Warning Content
  doc.font('Helvetica-Bold').fontSize(13).fillColor(text).text('Warning Notice', 50, doc.y + 10);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(line).stroke();
  doc.font('Helvetica').fontSize(11).fillColor(text)
    .text('Dear ' + loan.userId.username + ',', 50, doc.y + 20)
    .moveDown(1)
    .text('This is a formal warning regarding your overdue loan.')
    .moveDown(0.5)
    .text(`Loan Amount: Rs ${loan.amount.toFixed(2)}`)
    .text(`Balance Due: Rs ${loan.balance.toFixed(2)}`)
    .text(`Due Date: ${loan.repaymentSchedule[0].date.toLocaleDateString()}`)
    .moveDown(1)
    .text('Please make payment immediately to avoid further action. Continued failure to pay may result in legal action or a negative credit report.')
    .moveDown(1)
    .text('Sincerely,')
    .text('Loan Management Team')
    .text('support@lms.com | (011) 456-7890');

  // Footer
  doc.rect(0, 750, 595.28, 90).fill(primary);
  doc.fillColor('white').fontSize(9)
    .text('Loan Management System', 50, 770)
    .text('123 Finance Street, Colombo, Sri Lanka', 50, 785)
    .text('support@lms.com | (011) 456-7890', 50, 800);
  doc.end();
});

/* --------------------------------------------------------
   📄 Generate Modern Statement (PDF / CSV)
--------------------------------------------------------- */
router.get('/:id/statement', verifyToken, async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('userId', 'username email');
  const repayments = await Repayment.find({ loanId: req.params.id });
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  const format = req.query.format || 'pdf';
  if (format === 'csv') {
    const csvWriter = createObjectCsvWriter({
      path: 'statement.csv',
      header: [
        { id: 'date', title: 'Date' },
        { id: 'amount', title: 'Amount' },
        { id: 'balance', title: 'Balance After' },
      ],
    });
    let balance = loan.amount;
    const records = repayments.map(r => {
      balance -= r.amount;
      return { date: r.date.toLocaleDateString(), amount: r.amount, balance };
    });
    await csvWriter.writeRecords(records);
    return res.download('statement.csv');
  }

  // PDF Version
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=statement-${loan._id}.pdf`);
  doc.pipe(res);

  const primary = '#15803d';
  const sub = '#4b5563';
  const line = '#e5e7eb';
  const text = '#1f2937';

  // Header Bar
  doc.rect(0, 0, 595.28, 90).fill(primary);
  doc.fillColor('white').font('Helvetica-Bold').fontSize(22).text('Loan Statement', 50, 35);
  doc.fontSize(10).text(`Date: ${new Date().toLocaleDateString()}`, 450, 35, { align: 'right' });
  doc.fontSize(10).text(`Loan ID: ${loan._id}`, 450, 50, { align: 'right' });

  // Borrower Info
  doc.fillColor(text).font('Helvetica-Bold').fontSize(13).text('Customer Details', 50, 120);
  doc.font('Helvetica').fontSize(11).fillColor(sub)
    .text(`Name: ${loan.userId.username}`, 50, 140)
    .text(`Email: ${loan.userId.email}`, 50, 155)
    .moveDown(1);

  // Loan Info
  doc.font('Helvetica-Bold').fontSize(13).fillColor(text).text('Loan Summary', 50, doc.y + 10);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(line).stroke();
  doc.font('Helvetica').fontSize(11).fillColor(sub)
    .text(`Original Amount: Rs ${loan.amount.toFixed(2)}`, 50, doc.y + 10)
    .text(`Current Balance: Rs ${loan.balance.toFixed(2)}`, 50, doc.y + 25)
    .text(`Due Date: ${loan.repaymentSchedule[0].date.toLocaleDateString()}`, 50, doc.y + 40)
    .text(`Status: ${loan.status}`, 50, doc.y + 55);

  // Repayment History Table
  if (repayments.length > 0) {
    doc.moveDown(2);
    doc.font('Helvetica-Bold').fontSize(13).fillColor(text).text('Repayment History', 50, doc.y);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(line).stroke();

    const tableY = doc.y + 15;
    doc.font('Helvetica-Bold').fontSize(10).fillColor(primary)
      .text('Date', 50, tableY)
      .text('Amount', 200, tableY)
      .text('Balance After', 360, tableY);
    doc.moveTo(50, tableY + 12).lineTo(545, tableY + 12).strokeColor(line).stroke();

    let y = tableY + 25;
    let balance = loan.amount;
    repayments.sort((a, b) => a.date - b.date).forEach(r => {
      balance -= r.amount;
      doc.font('Helvetica').fontSize(10).fillColor(sub)
        .text(r.date.toLocaleDateString(), 50, y)
        .text(`Rs ${r.amount.toFixed(2)}`, 200, y)
        .text(`Rs ${balance.toFixed(2)}`, 360, y);
      y += 18;
    });
  } else {
    doc.moveDown(2);
    doc.font('Helvetica').fontSize(11).fillColor(sub).text('No repayments made yet.');
  }

  // Footer
  doc.rect(0, 750, 595.28, 90).fill(primary);
  doc.fillColor('white').fontSize(9)
    .text('Loan Management System', 50, 770)
    .text('support@lms.com | (011) 456-7890', 50, 785)
    .text('123 Finance Street, Colombo, Sri Lanka', 50, 800);
  doc.end();
});

/* --------------------------------------------------------
   ✏️ Update Loan (Customer for pending/rejected, Admin for pending/active/default)
--------------------------------------------------------- */
router.put('/:id', verifyToken, async (req, res) => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  let canUpdate = false;
  if (req.user.role === 'customer' && loan.userId.toString() === req.user.id && ['pending', 'rejected'].includes(loan.status)) {
    canUpdate = true;
  } else if (req.user.role === 'admin' && ['pending', 'active', 'default'].includes(loan.status)) {
    canUpdate = true;
  }
  if (!canUpdate) return res.status(403).json({ error: 'Access denied' });

  const { amount, purpose, dueDate } = req.body;

  if (amount !== undefined) {
    if (amount < 100 || amount > 1000000) return res.status(400).json({ error: 'Invalid amount. Must be between 100 and 1000000.' });
    loan.amount = amount;
    loan.balance = amount; // Reset balance to new amount
    loan.repaymentSchedule[0].amount = amount; // Update schedule
  }
  if (purpose) loan.purpose = purpose;
  if (dueDate) {
    const parsedDueDate = new Date(dueDate);
    if (isNaN(parsedDueDate.getTime()) || parsedDueDate <= new Date()) return res.status(400).json({ error: 'Due date must be a future date.' });
    loan.repaymentSchedule[0].date = parsedDueDate;
  }

  await loan.save();

  const io = req.app.get('io');
  const updater = await User.findById(req.user.id);

  if (req.user.role === 'customer') {
    // Notify all admins
    const admins = await User.find({ role: 'admin' });
    for (const admin of admins) {
      const notif = new Notification({
        userId: admin._id,
        message: `📝 User ${updater.username} updated their loan ${loan._id} (Status: ${loan.status}).`,
      });
      await notif.save();
      io.to(`user:${admin._id}`).emit('notification', notif.toObject());
    }
  } else if (req.user.role === 'admin') {
    // Notify the user
    const notif = new Notification({
      userId: loan.userId,
      message: `📝 Admin ${updater.username} updated your loan ${loan._id} (Status: ${loan.status}).`,
    });
    await notif.save();
    io.to(`user:${loan.userId}`).emit('notification', notif.toObject());
  }

  res.json(loan);
});

/* --------------------------------------------------------
   🗑️ Delete Loan (Customer for pending/rejected, Admin for pending/active/default)
--------------------------------------------------------- */
router.delete('/:id', verifyToken, async (req, res) => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  let canDelete = false;
  if (req.user.role === 'customer' && loan.userId.toString() === req.user.id && ['pending', 'rejected'].includes(loan.status)) {
    canDelete = true;
  } else if (req.user.role === 'admin' && ['pending', 'active', 'default'].includes(loan.status)) {
    canDelete = true;
  }
  if (!canDelete) return res.status(403).json({ error: 'Access denied' });

  await Loan.deleteOne({ _id: req.params.id });

  const io = req.app.get('io');
  const updater = await User.findById(req.user.id);

  if (req.user.role === 'customer') {
    // Notify all admins
    const admins = await User.find({ role: 'admin' });
    for (const admin of admins) {
      const notif = new Notification({
        userId: admin._id,
        message: `🗑️ User ${updater.username} deleted their loan ${loan._id} (Status: ${loan.status}).`,
      });
      await notif.save();
      io.to(`user:${admin._id}`).emit('notification', notif.toObject());
    }
  } else if (req.user.role === 'admin') {
    // Notify the user
    const notif = new Notification({
      userId: loan.userId,
      message: `🗑️ Admin ${updater.username} deleted your loan ${loan._id} (Status: ${loan.status}).`,
    });
    await notif.save();
    io.to(`user:${loan.userId}`).emit('notification', notif.toObject());
  }

  res.json({ message: 'Loan deleted successfully' });
});

module.exports = router;