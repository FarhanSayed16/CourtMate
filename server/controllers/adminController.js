const User = require('../models/User');
const Court = require('../models/Court');
const Booking = require('../models/Booking');

exports.users = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const filter = { role: { $ne: 'admin' } };
    if (role && role !== 'admin') {
      filter.role = role;
    }
    if (status) {
      filter.status = status;
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

exports.approveOwner = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'owner' },
      { status: 'active' },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'Owner not found' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.toggleBlock = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin') {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Unblocked owners return to pending so admin must explicitly re-approve them.
    user.status = user.status === 'blocked' ? (user.role === 'owner' ? 'pending' : 'active') : 'blocked';
    await user.save();
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.courts = async (req, res, next) => {
  try {
    const courts = await Court.find().populate('owner', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, data: courts });
  } catch (err) {
    next(err);
  }
};

exports.toggleCourt = async (req, res, next) => {
  try {
    const court = await Court.findById(req.params.id);
    if (!court) {
      return res.status(404).json({ success: false, message: 'Court not found' });
    }
    court.isActive = !court.isActive;
    await court.save();
    res.json({ success: true, data: court });
  } catch (err) {
    next(err);
  }
};

exports.stats = async (req, res, next) => {
  try {
    const [players, owners, pendingOwners, courts, bookings] = await Promise.all([
      User.countDocuments({ role: 'player' }),
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ role: 'owner', status: 'pending' }),
      Court.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' })
    ]);
    res.json({ success: true, data: { players, owners, pendingOwners, courts, bookings } });
  } catch (err) {
    next(err);
  }
};
