const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { generateSlots, isPast, validDate, validTime } = require('../utils/slots');

exports.createBooking = async (req, res, next) => {
  try {
    const { courtId, date, startTime } = req.body;
    if (!courtId || !validDate(date) || !validTime(startTime)) {
      return res.status(400).json({ success: false, message: 'Valid court, date (YYYY-MM-DD), and startTime (HH:mm) are required' });
    }

    const court = await Court.findById(courtId);
    if (!court || !court.isActive) {
      return res.status(404).json({ success: false, message: 'Court not available' });
    }

    if (isPast(date, startTime)) {
      return res.status(400).json({ success: false, message: 'Cannot book a past slot' });
    }

    const slot = generateSlots(court.openTime, court.closeTime, court.slotDuration).find(
      (s) => s.startTime === startTime
    );
    if (!slot) {
      return res.status(400).json({ success: false, message: 'Invalid time slot' });
    }

    const booking = await Booking.create({
      player: req.user._id,
      court: court._id,
      owner: court.owner,
      courtName: court.name,
      venueName: court.venueName,
      city: court.city,
      sport: court.sport,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: Math.round((court.pricePerHour * court.slotDuration) / 60)
    });

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    // Triggered by the unique partial index when two players book the same confirmed slot concurrently.
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Sorry, this slot was just booked. Please pick another.'
      });
    }
    next(err);
  }
};

exports.myBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ player: req.user._id }).sort({ date: -1, startTime: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, player: req.user._id });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Already cancelled' });
    }
    if (isPast(booking.date, booking.startTime)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a booking that has started' });
    }

    booking.status = 'cancelled';
    await booking.save();
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};
