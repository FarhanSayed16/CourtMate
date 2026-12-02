const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

/** Project safe public user fields without exposing passwordHash. */
const clean = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  status: u.status,
  createdAt: u.createdAt
});

exports.clean = clean;

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !String(name).trim() || !email || !EMAIL_RX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Valid name and email are required' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    // Never allow admin self-registration via the API.
    const safeRole = role === 'owner' ? 'owner' : 'player';

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone !== undefined ? String(phone).trim() : undefined,
      passwordHash: await bcrypt.hash(password, 10),
      role: safeRole,
      status: safeRole === 'owner' ? 'pending' : 'active'
    });

    res.status(201).json({
      success: true,
      data: { token: sign(user._id), user: clean(user) }
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account blocked. Contact admin.' });
    }

    res.json({
      success: true,
      data: { token: sign(user._id), user: clean(user) }
    });
  } catch (err) {
    next(err);
  }
};

exports.me = (req, res) => {
  res.json({ success: true, data: clean(req.user) });
};
