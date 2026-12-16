import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import productRoutes from './routes/productRoutes.js';
import userRoutes from './routes/userRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '.env') });
}

if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'test') {
  throw new Error(
    'FATAL: JWT_SECRET environment variable is required. Copy backend/.env.example to backend/.env and set JWT_SECRET.'
  );
}

if (
  process.env.NODE_ENV === 'production' &&
  process.env.JWT_SECRET === 'your_secure_random_secret'
) {
  throw new Error('FATAL: Replace placeholder JWT_SECRET with a strong random secret in production.');
}

const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
    .filter(Boolean);
};

const isOriginAllowed = (origin, allowedOrigins) => {
  const normalized = origin.replace(/\/+$/, '');
  return allowedOrigins.some((entry) => {
    if (entry === normalized) return true;
    if (entry.includes('*')) {
      const escaped = entry
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\*/g, '.*');
      return new RegExp(`^${escaped}$`, 'i').test(normalized);
    }
    return false;
  });
};

export const createApp = ({ maxLoginAttempts } = {}) => {
  const app = express();
  const allowedOrigins = getAllowedOrigins();
  const isProd = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

  if (isProd) {
    app.set('trust proxy', 1);
    if (!process.env.CLIENT_URL) {
      console.warn('WARNING: CLIENT_URL is not set in production; defaulting to http://localhost:5173');
    }
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || isOriginAllowed(origin, allowedOrigins)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS');
        err.statusCode = 403;
        return callback(err);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      optionsSuccessStatus: 204,
    })
  );

  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(maxLoginAttempts));
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/users', userRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use((err, _req, res, _next) => {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A record with that value already exists.',
      });
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Image file size must be 5 MB or less.',
      });
    }
    if (err.name === 'ValidationError') {
      const firstErr = Object.values(err.errors || {})[0];
      return res.status(400).json({
        success: false,
        message: firstErr?.message || 'Validation failed.',
      });
    }

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal server error';
    if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
      console.error('Server error:', err);
    }
    return res.status(statusCode).json({ success: false, message });
  });

  return app;
};

const startServer = async () => {
  try {
    await connectDB();
    const port = Number(process.env.PORT) || 5000;
    const app = createApp();
    app.listen(port, () => {
      console.log(`Server listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

const isDirectExecution =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  startServer();
}

export default createApp;
