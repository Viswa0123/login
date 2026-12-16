import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { COOKIE_NAME, getClearCookieOptions } from '../utils/generateToken.js';

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      res.clearCookie(COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'Session is invalid. Please sign in again.',
      });
    }

    if (!user.isActive) {
      res.clearCookie(COOKIE_NAME, getClearCookieOptions());
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact support.',
      });
    }

    req.user = user;
    return next();
  } catch {
    res.clearCookie(COOKIE_NAME, getClearCookieOptions());
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid. Please sign in again.',
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Admin privileges are required to perform this action.',
    });
  }
  return next();
};
