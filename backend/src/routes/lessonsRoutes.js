const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { list, getOne, create, update } = require('../controllers/lessonsController');
const router = express.Router();
router.get('/', auth, list);
router.get('/:id', auth, getOne);
router.post('/', auth, requireRole('director','teacher','administrator'), create);
router.put('/:id', auth, requireRole('director','teacher','administrator'), update);
module.exports = router;
