const router = require('express').Router();
const c = require('../controllers/courtController');

// Static /cities route must precede dynamic /:id so Express does not treat "cities" as an ObjectId.
router.get('/', c.listCourts);
router.get('/cities', c.cities);
router.get('/:id/slots', c.getSlots);
router.get('/:id', c.getCourt);

module.exports = router;
