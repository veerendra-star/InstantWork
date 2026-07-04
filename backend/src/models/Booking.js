const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text: { type: String, required: true },
  time: { type: Date, default: Date.now },
});

const bookingSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { 
    type: String, 
    enum: ['Pending', 'Accepted', 'Reached', 'Started', 'Completed', 'Cancelled'], 
    default: 'Pending' 
  },
  otp: { type: String },
  workStartTime: { type: Date },
  workEndTime: { type: Date },
  workPhotos: [{ type: String }],
  workNotes: { type: String },
  workerMarkedComplete: { type: Boolean, default: false },
  paymentStatus: { type: String, enum: ['Pending', 'Released'], default: 'Pending' },
  rating: {
    workerToOwner: { type: Number },
    ownerToWorker: { type: Number }
  },
  reviews: {
    workerToOwner: { type: String },
    ownerToWorker: { type: String }
  },
  messages: [messageSchema],
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
