import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

export const createAuthRouter = (
  maxLoginAttempts = Number(process.env.LOGIN_RATE_LIMIT_MAX) || 15
) => {
  const router = express.Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: maxLoginAttempts,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many login attempts from this IP. Please try again in 15 minutes.',
    },
  });

  router.post('/register', register);
  router.post('/login', loginLimiter, login);
  router.post('/logout', logout);
  router.get('/me', protect, getMe);
  router.post('/forgot-password', forgotPassword);
  router.post('/reset-password/:token', resetPassword);

  return router;
};

export default createAuthRouter();
