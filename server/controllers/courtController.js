const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { generateSlots, isPast, validDate, escapeRegex } = require('../utils/slots');

exports.listCourts = async (req, res, next) => {
  try {
    const { q, sport, city, maxPrice } = req.query;
    const filter = { isActive: true };

    if (sport) {
      filter.sport = String(sport).trim();
    }
    if (city && String(city).trim()) {
      filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const parsed = Number(maxPrice);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        filter.pricePerHour = { $lte: parsed };
      }
    }
    if (q && String(q).trim()) {
      const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: rx }, { venueName: rx }, { address: rx }, { city: rx }];
    }

    const courts = await Court.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: courts });
  } catch (err) {
    next(err);
  }
};

exports.cities = async (req, res, next) => {
  try {
    const cities = await Court.find({ isActive: true }).distinct('city');
    res.json({ success: true, data: cities.sort((a, b) => a.localeCompare(b)) });
  } catch (err) {
    next(err);
  }
};

exports.getCourt = async (req, res, next) => {
  try {
    const court = await Court.findById(req.params.id).populate('owner', 'name');
    if (!court || !court.isActive) {
      return res.status(404).json({ success: false, message: 'Court not found' });
    }
    res.json({ success: true, data: court });
  } catch (err) {
    next(err);
  }
};

exports.getSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!validDate(date)) {
      return res.status(400).json({ success: false, message: 'Valid date required (YYYY-MM-DD)' });
    }

    const court = await Court.findById(req.params.id);
    if (!court || !court.isActive) {
      return res.status(404).json({ success: false, message: 'Court not found' });
    }

    const taken = await Booking.find({ court: court._id, date, status: 'confirmed' }).select('startTime');
    const takenSet = new Set(taken.map((b) => b.startTime));

    const slots = generateSlots(court.openTime, court.closeTime, court.slotDuration).map((slot) => ({
      ...slot,
      available: !takenSet.has(slot.startTime) && !isPast(date, slot.startTime)
    }));

    res.json({ success: true, data: { date, slots } });
  } catch (err) {
    next(err);
  }
};
