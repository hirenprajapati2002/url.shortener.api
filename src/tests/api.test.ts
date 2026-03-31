import request from 'supertest';
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from '../routes/auth.routes';
import linkRoutes from '../routes/url.routes';
import { errorHandler } from '../middleware/errorHandler';
import { notFoundHandler } from '../middleware/notFoundHandler';
import { requestLogger } from '../middleware/requestLogger';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';
import { redirect } from '../controllers/url.controller';

dotenv.config();

// Setup Express app for testing
const app: Express = express();

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(requestLogger);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ limit: '10kb', extended: true }));

// Routes
app.get('/:code', rateLimitMiddleware, redirect);
app.use('/auth', authRoutes);
app.use('/links', linkRoutes);
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});
app.use(notFoundHandler);
app.use(errorHandler);

describe('URL Shortener API Tests', () => {
  let jwtToken: string;
  let userId: string;
  let shortCode: string;
  let testEmail = `test_${Date.now()}@example.com`;
  const testPassword = 'password123';

  // ============================================
  // Authentication Tests
  // ============================================
  describe('Authentication', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(testEmail);

      jwtToken = response.body.data.token;
      userId = response.body.data.user.id;
    });

    it('should reject duplicate registration', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
        })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('USER_EXISTS');
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.user.email).toBe(testEmail);
    });

    it('should reject login with invalid password', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: testEmail,
          password: 'wrongpassword',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('should reject login with non-existent email', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: testPassword,
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  // ============================================
  // Links Management Tests
  // ============================================
  describe('Links Management', () => {
    it('should create a short link', async () => {
      const response = await request(app)
        .post('/links')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send({
          original_url: 'https://www.github.com/torvalds/linux',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('short_code');
      expect(response.body.data).toHaveProperty('original_url');
      expect(response.body.data.click_count).toBe(0);
      expect(response.body.data.original_url).toBe('https://www.github.com/torvalds/linux');

      shortCode = response.body.data.short_code;
    });

    it('should reject creating link without authentication', async () => {
      const response = await request(app)
        .post('/links')
        .send({
          original_url: 'https://example.com',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject invalid URL format', async () => {
      const response = await request(app)
        .post('/links')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send({
          original_url: 'not a valid url',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should get user links', async () => {
      const response = await request(app)
        .get('/links/my')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('short_code');
      expect(response.body.data[0]).toHaveProperty('original_url');
      expect(response.body.data[0]).toHaveProperty('click_count');
    });

    it('should reject getting links without authentication', async () => {
      const response = await request(app)
        .get('/links/my')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  // ============================================
  // Statistics Tests
  // ============================================
  describe('Link Statistics', () => {
    it('should get link statistics', async () => {
      const response = await request(app)
        .get(`/links/stats/${shortCode}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('short_code');
      expect(response.body.data).toHaveProperty('click_count');
      expect(response.body.data.short_code).toBe(shortCode);
    });

    it('should return 404 for non-existent link', async () => {
      const response = await request(app)
        .get('/links/stats/invalid')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('LINK_NOT_FOUND');
    });
  });

  // ============================================
  // Redirect Tests
  // ============================================
  describe('Link Redirects', () => {
    it('should redirect to original URL and increment clicks', async () => {
      const response = await request(app)
        .get(`/${shortCode}`)
        .expect(301);

      expect(response.headers.location).toBe('https://www.github.com/torvalds/linux');
    });

    it('should increment click count after redirect', async () => {
      // Get initial click count
      const statsResponse1 = await request(app).get(`/links/stats/${shortCode}`);
      const initialClicks = statsResponse1.body.data.click_count;

      // Redirect
      await request(app).get(`/${shortCode}`);

      // Get updated click count
      const statsResponse2 = await request(app).get(`/links/stats/${shortCode}`);
      const updatedClicks = statsResponse2.body.data.click_count;

      expect(updatedClicks).toBe(initialClicks + 1);
    });

    it('should return 404 for non-existent short code', async () => {
      const response = await request(app)
        .get('/nonexistent')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('LINK_NOT_FOUND');
    });

    it('should have rate limiting (10 requests/min per IP)', async () => {
      // Make 11 requests quickly
      for (let i = 0; i < 11; i++) {
        const response = await request(app).get(`/${shortCode}`);
        
        if (i < 10) {
          // First 10 should succeed (redirect)
          expect(response.status).toBe(301);
        } else {
          // 11th should be rate limited
          expect(response.status).toBe(429);
          expect(response.body.success).toBe(false);
          expect(response.body.error.code).toBe('TOO_MANY_REQUESTS');
        }
      }
    });
  });

  // ============================================
  // Health Check Test
  // ============================================
  describe('Health Check', () => {
    it('should return health check status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  // ============================================
  // Error Handling Tests
  // ============================================
  describe('Error Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/unknown/route')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('should handle invalid JSON', async () => {
      const response = await request(app)
        .post('/auth/login')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
