import { Request, Response, NextFunction } from 'express';
import { linkService } from '../services/url.service';
import { createLinkValidator } from '../validators/url.validator';
import { ApiSuccessResponse } from '../types';

// Extend Express Request to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

// Create a new shortened link
export const createLink = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = createLinkValidator.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message,
        },
        timestamp: new Date().toISOString(),
      });
    }

    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User ID not found in request',
        },
        timestamp: new Date().toISOString(),
      });
    }

    const result = await linkService.createLink(userId, value.original_url);

    const response: ApiSuccessResponse<any> = {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

// Get user's links
export const getUserLinks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User ID not found in request',
        },
        timestamp: new Date().toISOString(),
      });
    }

    const result = await linkService.getUserLinks(userId);

    const response: ApiSuccessResponse<any> = {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};

// Redirect to original URL (public endpoint, uses rate limiting)
export const redirect = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.params;

    const originalUrl = await linkService.getOriginalUrlAndIncrementClicks(code);

    // Redirect with 301 (permanent redirect)
    res.redirect(301, originalUrl);
  } catch (error) {
    next(error);
  }
};

// Get link statistics
export const getLinkStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.params;

    const result = await linkService.getLinkStats(code);

    const response: ApiSuccessResponse<any> = {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};

