const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { validateHours, validDate } = require('../utils/slots');

const ALLOWED_FIELDS = [
  'name',
  'sport',
  'venueName',
  'address',
  'city',
  'description',
  'amenities',
  'image',
  'pricePerHour',
  'openTime',
  'closeTime',
  'slotDuration'
];

const pick = (body) =>
  ALLOWED_FIELDS.reduce((acc, key) => (body[key] !== undefined ? { ...acc, [key]: body[key] } : acc), {});

exports.myCourts = async (req, res, next) => {
  try {
    const courts = await Court.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: courts });
  } catch (err) {
    next(err);
  }
};

exports.createCourt = async (req, res, next) => {
  try {
    const data = pick(req.body);
    const hoursError = validateHours(
      data.openTime || '06:00',
      data.closeTime || '22:00',
      data.slotDuration !== undefined ? data.slotDuration : 60
    );
    if (hoursError) {
      return res.status(400).json({ success: false, message: hoursError });
    }

    const court = await Court.create({ ...data, owner: req.user._id });
    res.status(201).json({ success: true, data: court });
  } catch (err) {
    next(err);
  }
};

exports.updateCourt = async (req, res, next) => {
  try {
    const court = await Court.findOne({ _id: req.params.id, owner: req.user._id });
    if (!court) {
      return res.status(404).json({ success: false, message: 'Court not found' });
    }

    const data = pick(req.body);
    const mergedOpen = data.openTime !== undefined ? data.openTime : court.openTime;
    const mergedClose = data.closeTime !== undefined ? data.closeTime : court.closeTime;
    const mergedDuration = data.slotDuration !== undefined ? data.slotDuration : court.slotDuration;

    const hoursError = validateHours(mergedOpen, mergedClose, mergedDuration);
    if (hoursError) {
      return res.status(400).json({ success: false, message: hoursError });
    }

    Object.assign(court, data);
    await court.save();
    res.json({ success: true, data: court });
  } catch (err) {
    next(err);
  }
};

exports.deleteCourt = async (req, res, next) => {
  try {
    const court = await Court.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!court) {
      return res.status(404).json({ success: false, message: 'Court not found' });
    }
    res.json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

exports.myBookings = async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.date !== undefined && req.query.date !== '') {
      if (!validDate(req.query.date)) {
        return res.status(400).json({ success: false, message: 'Valid date required (YYYY-MM-DD)' });
      }
      filter.date = req.query.date;
    }

    const bookings = await Booking.find(filter)
      .populate('player', 'name phone')
      .sort({ date: -1, startTime: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};
