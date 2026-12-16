import User from '../models/User.js';
import { formatUser } from '../utils/generateToken.js';

const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export const getProfile = (req, res) =>
  res.status(200).json({
    success: true,
    user: formatUser(req.user),
  });

export const updateProfile = async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = req.body?.phone !== undefined ? String(req.body.phone).trim() : '';

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be between 2 and 100 characters.',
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

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name, phone } },
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatUser(updatedUser),
    });
  } catch (error) {
    return next(error);
  }
};
