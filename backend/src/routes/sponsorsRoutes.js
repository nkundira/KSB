const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { list, create, update } = require('../controllers/sponsorsController');
const router = express.Router();
router.get('/', auth, list);
router.post('/', auth, requireRole('director','administrator'), create);
router.put('/:id', auth, requireRole('director','administrator'), update);
module.exports = router;
