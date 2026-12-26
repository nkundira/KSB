const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { list, create, categories } = require('../controllers/expensesController');
const router = express.Router();
router.get('/', auth, list);
router.get('/categories', auth, categories);
router.post('/', auth, requireRole('director','accountant'), create);
module.exports = router;
