const router = require('express').Router();
const { protect, authorize, approvedOwner } = require('../middleware/auth');
const c = require('../controllers/ownerController');

router.use(protect, authorize('owner'));

router.get('/courts', c.myCourts);
router.post('/courts', approvedOwner, c.createCourt);
router.put('/courts/:id', approvedOwner, c.updateCourt);
router.delete('/courts/:id', c.deleteCourt);
router.get('/bookings', c.myBookings);

module.exports = router;
