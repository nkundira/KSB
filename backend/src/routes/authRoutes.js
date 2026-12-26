const express = require('express');
const { login, me, autoLogin, setupStatus, setup, signupStatus, recoveryStatus, signup, resetPassword } = require('../controllers/authController');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.get('/setup-status', setupStatus);
router.post('/setup', setup);
router.get('/signup-status', signupStatus);
router.get('/recovery-status', recoveryStatus);
router.post('/signup', signup);
router.post('/reset-password', resetPassword);
router.post('/login', login);
router.post('/auto-login', autoLogin);
router.get('/me', auth, me);

module.exports = router;
