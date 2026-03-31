import { Request, Response } from 'express';
import { ApiErrorResponse } from '../types';

export const notFoundHandler = (req: Request, res: Response) => {
  const errorResponse: ApiErrorResponse = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
    timestamp: new Date().toISOString(),
  };

  res.status(404).json(errorResponse);
};
