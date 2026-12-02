const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/profileController');

router.use(protect);
router.get('/', c.getProfile);
router.put('/', c.updateProfile);

module.exports = router;
