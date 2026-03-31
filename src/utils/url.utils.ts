import { randomBytes } from 'crypto';

// Generate a random short code (6 characters)
export const generateShortCode = (): string => {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  const bytes = randomBytes(6);
  
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  
  return code;
};

// Validate URL format
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

