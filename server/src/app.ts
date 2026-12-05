import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import branchRoutes   from './routes/branches';
import categoryRoutes from './routes/categories';
import productRoutes  from './routes/products';
import cakeRoutes     from './routes/cakes';
import coffeeRoutes   from './routes/coffee';
import journalRoutes  from './routes/journal';
import reviewRoutes   from './routes/reviews';
import contactRoutes  from './routes/contact';
import orderRoutes    from './routes/orders';
import staffRoutes    from './routes/staff';
import adminRoutes    from './routes/admin';
import { errorHandler, notFound } from './middleware/errorHandler';

const app = express();

// Trust the first proxy hop (required for rate-limiter IP detection behind Nginx/load-balancers)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS — return 403 (not 500) for rejected origins
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(',');
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      const err = Object.assign(new Error('CORS: origin not allowed'), { statusCode: 403 });
      cb(err as Error);
    },
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting — 150 requests per minute per IP for general API
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    // The test suite fires many requests from one IP in seconds.
    max: process.env.NODE_ENV === 'test' ? 10000 : 150,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down.' },
  })
);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/branches',   branchRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products',   productRoutes);
app.use('/api/cakes',      cakeRoutes);
app.use('/api/coffee',     coffeeRoutes);
app.use('/api/journal',    journalRoutes);
app.use('/api/reviews',    reviewRoutes);
app.use('/api',            contactRoutes);  // POST /api/contact, POST /api/newsletter
app.use('/api/orders',     orderRoutes);
app.use('/api/staff',      staffRoutes);
app.use('/api/admin',      adminRoutes);

// 404 and global error handler (must come last)
app.use(notFound);
app.use(errorHandler);

export default app;
