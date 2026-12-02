const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const c = require('../controllers/bookingController');

router.use(protect, authorize('player'));

router.post('/', c.createBooking);
router.get('/my', c.myBookings);
router.patch('/:id/cancel', c.cancelBooking);

module.exports = router;
