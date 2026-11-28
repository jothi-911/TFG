const express = require('express');
const router = express.Router();
const { registerUser, loginUser, logoutUser, updatePassword, forgotPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.put('/password', protect, updatePassword);
router.post('/forgot-password', forgotPassword);

module.exports = router;
