const express = require('express');
const mongoose = require('mongoose');
const http = require('http');
const socketIo = require('socket.io');
const cron = require('node-cron');
const Loan = require('./models/Loan');
const User = require('./models/User');
const Notification = require('./models/Notification');
const authRouter = require('./routes/auth');
const loansRouter = require('./routes/loans');
const repaymentsRouter = require('./routes/repayments'); // Import repayments router
const notificationsRouter = require('./routes/notifications');
require('dotenv').config();
const cors = require('cors');

const app = express();
app.use(cors()); // ✅ Allow frontend requests
app.use(express.json());

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
  }
});

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/loans', loansRouter);
app.use('/api/repayments', repaymentsRouter); // Mount repayments routes
app.use('/api/notifications', notificationsRouter);
app.set('io', io);

// Socket connection
io.on('connection', (socket) => {
  console.log('User connected');
  socket.on('join', (userId) => {
    socket.join(`user:${userId}`);
  });
  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

// Cron job to check for overdue loans every minute (for demo; adjust to daily in production, e.g., '0 0 * * *')
cron.schedule('* * * * *', async () => {
  console.log('Checking for overdue loans');
  const loans = await Loan.find({ status: 'active' });
  for (const loan of loans) {
    const overdue = loan.repaymentSchedule.some(s => s.date < new Date() && loan.balance > 0);
    if (overdue && !loan.overdueNotified) {
      // Notify user
      const userNotif = new Notification({
        userId: loan.userId,
        message: `Your loan ${loan._id} is overdue. Please make a payment soon.`
      });
      await userNotif.save();
      io.to(`user:${loan.userId}`).emit('notification', userNotif.toObject());

      // Notify admins
      const admins = await User.find({ role: 'admin' });
      for (const admin of admins) {
        const adminNotif = new Notification({
          userId: admin._id,
          message: `Loan ${loan._id} for user ${loan.userId} is overdue.`
        });
        await adminNotif.save();
        io.to(`user:${admin._id}`).emit('notification', adminNotif.toObject());
      }

      // Mark as notified
      loan.overdueNotified = true;
      await loan.save();
    }
  }
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    server.listen(process.env.PORT || 5000, () => console.log(`Server running on port ${process.env.PORT || 5000}`));
  })
  .catch(err => console.error('MongoDB connection error:', err));