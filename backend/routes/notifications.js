const express = require('express');
const jwt = require('jsonwebtoken');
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

// Get notifications for user
router.get('/', verifyToken, async (req, res) => {
  const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(notifications);
});

// Mark as read
router.put('/:id/read', verifyToken, async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification || notification.userId.toString() !== req.user.id) return res.status(404).json({ error: 'Not found' });
  notification.read = true;
  await notification.save();
  res.json({ message: 'Marked as read' });
});

module.exports = router;