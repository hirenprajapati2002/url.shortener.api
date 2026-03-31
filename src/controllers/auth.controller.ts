import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';
import { loginValidator, registerValidator } from '../validators/auth.validator';
import { ApiSuccessResponse } from '../types';

// Login endpoint
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = loginValidator.validate(req.body);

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

    const result = await userService.login(value.email, value.password);

    const response: ApiSuccessResponse<any> = {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    };

    res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};

// Register endpoint (optional, for signup)
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = registerValidator.validate(req.body);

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

    const result = await userService.register(value.email, value.password);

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
