import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env';
import apiRouter from './routes/api.router';
import { getHealth } from './controllers/health.controller';
import { notFoundHandler } from './middlewares/notFound';
import { errorHandler } from './middlewares/errorHandler';

// Disable query buffering so operations fail fast when DB is disconnected
mongoose.set('bufferCommands', false);

const app: Application = express();

// Cross-Origin Resource Sharing (CORS) - Allows web console and mobile dev clients
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization'],
  })
);
app.options('*', cors());

// Security headers with permissive cross-origin resource policy
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Request logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'));
}

// Body parsing with 85mb limit for media & document uploads (supports up to 60MB video)
// Also capture rawBody for Cashfree HMAC-SHA256 webhook signature verification
app.use(
  express.json({
    limit: '85mb',
    verify: (req: any, _res, buf) => {
      if (buf && buf.length) {
        req.rawBody = buf.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ limit: '85mb', extended: true }));

// Root health route
app.get('/', getHealth);

// Mount API routes
app.use(env.API_PREFIX, apiRouter);

// 404 handler for unmatched routes
app.use(notFoundHandler);

// Central error handler
app.use(errorHandler);

export default app;
