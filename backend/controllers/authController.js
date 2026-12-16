import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  COOKIE_NAME,
  formatUser,
  generateToken,
  getClearCookieOptions,
  getCookieOptions,
} from '../utils/generateToken.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const DUMMY_HASH = bcrypt.hashSync('DummyTimingGuard#2026', 12);

const isStrongPassword = (password) =>
  typeof password === 'string' &&
  password.length >= 8 &&
  password.length <= 72 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

export const register = async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = req.body?.phone ? String(req.body.phone).trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = req.body?.confirmPassword;

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be between 2 and 100 characters.',
      });
    }
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }
    if (phone) {
      const digits = phone.replace(/\D/g, '').length;
      if (!PHONE_REGEX.test(phone) || digits < 7 || digits > 15) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid phone number (7-15 digits).',
        });
      }
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message:
          'Password must be 8-72 characters and include uppercase, lowercase, a number, and a symbol.',
      });
    }
    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }
    if (req.body?.acceptTerms === false) {
      return res.status(400).json({
        success: false,
        message: 'You must accept the Terms and Conditions.',
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'USER',
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully. Please sign in.',
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!email || !EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and password are required.',
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    const token = generateToken(user._id, rememberMe);
    res.cookie(COOKIE_NAME, token, getCookieOptions(rememberMe));

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (_req, res) => {
  res.clearCookie(COOKIE_NAME, getClearCookieOptions());
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

export const getMe = (req, res) =>
  res.status(200).json({ success: true, user: formatUser(req.user) });

export const forgotPassword = async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const user = await User.findOne({ email });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save({ validateBeforeSave: false });

      if (process.env.NODE_ENV === 'development') {
        const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
        console.info(`[DEV] Password reset link for ${email}: ${clientUrl}/reset-password/${rawToken}`);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, password reset instructions have been sent.',
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const rawToken = typeof req.params.token === 'string' ? req.params.token.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = req.body?.confirmPassword;

    if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
      });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message:
          'Password must be 8-72 characters and include uppercase, lowercase, a number, and a symbol.',
      });
    }
    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.clearCookie(COOKIE_NAME, getClearCookieOptions());
    return res.status(200).json({
      success: true,
      message: 'Password reset successful. Please sign in with your new password.',
    });
  } catch (error) {
    return next(error);
  }
};
