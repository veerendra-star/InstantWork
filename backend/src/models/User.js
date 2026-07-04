const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['owner', 'worker'], required: true },
  location: { type: String },
  businessName: { type: String },
  businessType: { type: String },
  gst: { type: String },
  skills: [{ type: String }],
  rating: { type: Number, default: 0 },
  jobsDone: { type: Number, default: 0 },
  avatarUrl: { type: String },
  kycDocUrl: { type: String },
  expoPushToken: { type: String },
  lastActiveAt: { type: Date, default: Date.now },
  emergencyContacts: [{ name: { type: String }, number: { type: String } }],
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);