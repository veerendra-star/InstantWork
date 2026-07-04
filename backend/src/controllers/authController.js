const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
  try {
    const { name, phone, password, role, location, businessName, businessType, gst, skills } = req.body;
    console.log(`[Register Request] phone: ${phone}, name: ${name}, role: ${role}`);
    const existing = await User.findOne({ phone });
    if (existing) {
      console.log(`[Register Failed] Phone ${phone} is already registered.`);
      return res.status(400).json({ message: 'Phone already registered' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      phone,
      password: hashed,
      role,
      location,
      businessName,
      businessType,
      gst,
      skills,
      lastActiveAt: new Date()
    });
    console.log(`[Register Success] Created user ID: ${user._id}`);
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        location: user.location,
        businessName: user.businessName,
        businessType: user.businessType,
        skills: user.skills,
        rating: user.rating,
        jobsDone: user.jobsDone,
        avatarUrl: user.avatarUrl,
        kycDocUrl: user.kycDocUrl
      }
    });
  } catch (err) {
    console.error('[Register Error]', err);
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    console.log(`[Login Request] phone: ${phone}`);
    const user = await User.findOne({ phone });
    if (!user) {
      console.log(`[Login Failed] User not found for phone: ${phone}`);
      return res.status(400).json({ message: 'User not found' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      console.log(`[Login Failed] Wrong password for phone: ${phone}`);
      return res.status(400).json({ message: 'Wrong password' });
    }
    console.log(`[Login Success] User ${user.name} logged in.`);
    user.lastActiveAt = new Date();
    await user.save();

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        location: user.location,
        businessName: user.businessName,
        businessType: user.businessType,
        skills: user.skills,
        rating: user.rating,
        jobsDone: user.jobsDone,
        avatarUrl: user.avatarUrl,
        kycDocUrl: user.kycDocUrl
      }
    });
  } catch (err) {
    console.error('[Login Error]', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { emergencyContacts, avatarUrl, kycDocUrl, location, skills } = req.body;
    const updateFields = {};
    if (emergencyContacts !== undefined) updateFields.emergencyContacts = emergencyContacts;
    if (avatarUrl !== undefined) updateFields.avatarUrl = avatarUrl;
    if (kycDocUrl !== undefined) updateFields.kycDocUrl = kycDocUrl;
    if (location !== undefined) updateFields.location = location;
    if (skills !== undefined) updateFields.skills = skills;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updateFields },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    res.json({ url: req.file.path });
  } catch (err) {
    console.error('[Upload Error]', err);
    res.status(500).json({ message: err.message });
  }
};

exports.heartbeat = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { lastActiveAt: new Date() } },
      { new: true }
    );
    res.json({ success: true, lastActiveAt: user.lastActiveAt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('[getUserProfile Error]', err.message);
    res.status(500).json({ message: err.message });
  }
};