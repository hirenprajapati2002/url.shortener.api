import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { AppError } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY = '7d';

export interface DecodedToken {
  userId: string;
  email: string;
}

export class AuthService {
  // Hash password
  static async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  // Compare password
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  // Generate JWT token
  static generateToken(userId: string, email: string): string {
    return jwt.sign({ userId, email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRY,
    });
  }

  // Verify JWT token
  static verifyToken(token: string): DecodedToken {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
      return decoded;
    } catch (error) {
      throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired token');
    }
  }

  // Extract token from header
  static extractToken(authHeader?: string): string {
    if (!authHeader) {
      throw new AppError(401, 'NO_TOKEN', 'Authorization header is required');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new AppError(401, 'INVALID_AUTH_HEADER', 'Invalid authorization header format');
    }

    return parts[1];
  }
}
