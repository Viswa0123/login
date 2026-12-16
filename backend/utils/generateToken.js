import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'ecom_auth_token';

export const generateToken = (userId, rememberMe = false) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : '1d',
  });

export const getCookieOptions = (rememberMe = false) => {
  const isProd = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    path: '/',
  };

  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000;
  }

  return options;
};

export const formatUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role || 'USER',
  isActive: user.isActive !== false,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});
