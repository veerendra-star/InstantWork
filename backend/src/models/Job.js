const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  location: { type: String, required: true },
  locationLat: { type: Number },
  locationLng: { type: Number },
  pay: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String },
  workers: { type: Number, default: 1 },
  status: { type: String, enum: ['Active', 'Closed'], default: 'Active' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  applicants: [{
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['Pending', 'Accepted', 'Rejected'], default: 'Pending' },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);