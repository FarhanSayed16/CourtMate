const jwt = require('jsonwebtoken');
const User = require('../models/User');

/** Verify JWT, fetch live user status from DB, and attach req.user. */
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Please log in' });
    }

    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account blocked' });
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/** Restrict route access to specified user roles. */
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  next();
};

/** Ensure an owner account has been approved by admin before managing courts. */
exports.approvedOwner = (req, res, next) => {
  if (!req.user || req.user.status !== 'active') {
    return res.status(403).json({ success: false, message: 'Your account is awaiting admin approval' });
  }
  next();
};
