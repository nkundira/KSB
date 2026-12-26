const express = require('express');
const { auth } = require('../middleware/auth');
const { overview } = require('../controllers/dashboardController');
const router = express.Router();
router.get('/overview', auth, overview);
module.exports = router;
