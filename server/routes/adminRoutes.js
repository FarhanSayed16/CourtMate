const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const c = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/users', c.users);
router.patch('/users/:id/approve', c.approveOwner);
router.patch('/users/:id/block', c.toggleBlock);
router.get('/courts', c.courts);
router.patch('/courts/:id/toggle', c.toggleCourt);
router.get('/stats', c.stats);

module.exports = router;
