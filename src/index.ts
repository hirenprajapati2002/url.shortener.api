import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes';
import linkRoutes from './routes/url.routes';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import { rateLimitMiddleware } from './middleware/rateLimit.middleware';
import { redirect } from './controllers/url.controller';

dotenv.config();

const app: Express = express();

// Security middleware
app.use(helmet());
app.use(cors());

// Logging
app.use(morgan('combined'));
app.use(requestLogger);

// Body parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ limit: '10kb', extended: true }));

// Routes

// Public redirect endpoint with rate limiting
app.get('/:code', rateLimitMiddleware, redirect);

// Auth endpoints
app.use('/auth', authRoutes);

// Links endpoints
app.use('/links', linkRoutes);

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, () => {
  console.log(`✅ Server is running on http://${HOST}:${PORT}`);
  console.log(`🔗 API Base: http://${HOST}:${PORT}`);
  console.log(`💚 Health Check: http://${HOST}:${PORT}/health`);
});

export default app;

