import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'ecom_auth_token';

const isProductionEnv = () =>
  process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

export const generateToken = (userId, rememberMe = false) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : '1d',
  });

export const getCookieOptions = (rememberMe = false) => {
  const isProd = isProductionEnv();
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');
  const secure = isProd || sameSite === 'none';

  const options = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };

  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000;
  }

  return options;
};

export const getClearCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getCookieOptions(false);
  return { httpOnly, secure, sameSite, path };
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
