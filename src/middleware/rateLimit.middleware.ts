import { Request, Response, NextFunction } from 'express';
import { AppError } from '../types';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 10;

export const rateLimitMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  if (!store[ip]) {
    store[ip] = {
      count: 1,
      resetTime: now + WINDOW_MS,
    };
    next();
    return;
  }

  if (now > store[ip].resetTime) {
    // Reset window
    store[ip] = {
      count: 1,
      resetTime: now + WINDOW_MS,
    };
    next();
    return;
  }

  store[ip].count++;

  if (store[ip].count > MAX_REQUESTS) {
    return next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `Too many requests. Maximum ${MAX_REQUESTS} requests per minute allowed.`
      )
    );
  }

  next();
};
