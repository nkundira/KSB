const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { list, create } = require('../controllers/academicController');

const router = express.Router();
router.get('/', auth, list);
router.post('/', auth, requireRole('director', 'administrator'), create);

module.exports = router;
