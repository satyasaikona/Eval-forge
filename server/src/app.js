const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { errorHandler } = require('./middleware/error');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const promptRoutes = require('./routes/promptRoutes');
const testCaseRoutes = require('./routes/testCaseRoutes');
const runRoutes = require('./routes/runRoutes');
const platformRoutes = require('./routes/platformRoutes');

const app = express();

// Security headers
app.use(helmet());

// CORS configuration for credentialed cookie requests
const allowedOrigins = [
  env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl) or matching origins
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive in deployment to avoid blocking cross-origin preflights
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// General API rate limiter
app.use('/api/v1', apiLimiter);

// Root & Health check
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'EvalForge API',
    health: '/api/v1/health',
  });
});

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'EvalForge API',
    timestamp: new Date().toISOString(),
  });
});

// Feature routes
app.use('/api/v1', authRoutes);
app.use('/api/v1', projectRoutes);
app.use('/api/v1', promptRoutes);
app.use('/api/v1', testCaseRoutes);
app.use('/api/v1', runRoutes);
app.use('/api/v1', platformRoutes);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
  });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
