const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { registerValidators, loginValidators, refreshValidators, forgotPasswordValidators, resetPasswordValidators } = require('../utils/validators');
const { publicRateLimiter } = require('../middleware/rateLimiter');

router.post('/register', publicRateLimiter, registerValidators, authController.register);
router.post('/login',    publicRateLimiter, loginValidators,    authController.login);
router.post('/refresh',  refreshValidators,                     authController.refresh);
router.post('/logout',   authMiddleware,                        authController.logout);
router.post('/forgot-password', publicRateLimiter, forgotPasswordValidators, authController.forgotPassword);
router.post('/reset-password/:token', resetPasswordValidators,  authController.resetPassword);
router.get('/me',        authMiddleware,                        authController.getMe);

module.exports = router;
