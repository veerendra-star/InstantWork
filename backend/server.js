const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { initReminderCron } = require('./src/jobs/reminderCron');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Attach socket.io to global object for notifications service
global.io = io;

app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/jobs', require('./src/routes/jobRoutes'));
app.use('/api/bookings', require('./src/routes/bookingRoutes'));
app.use('/api/notifications', require('./src/routes/notificationRoutes'));
app.use('/api/payments', require('./src/routes/paymentRoutes'));
app.use('/api/reviews', require('./src/routes/reviewRoutes'));

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle joining job/booking chat rooms
  socket.on('joinRoom', (bookingId) => {
    socket.join(bookingId);
    console.log(`Socket ${socket.id} joined booking room: ${bookingId}`);
  });

  // Handle joining individual user room for targeted notifications
  socket.on('joinUser', (userId) => {
    socket.join(userId.toString());
    console.log(`Socket ${socket.id} joined user room: ${userId}`);
  });

  socket.on('sendMessage', (data) => {
    io.to(data.bookingId).emit('receiveMessage', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected ✅');
    
    // Start Cron scheduler
    initReminderCron();
    
    server.listen(process.env.PORT || 5000, '0.0.0.0', () => {
      console.log(`Server running on port ${process.env.PORT || 5000} ✅`);
    });
  })
  .catch(err => console.log('MongoDB error:', err));