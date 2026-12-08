import jwt from 'jsonwebtoken';
import AppError from '../utils/AppError.js';

/**
 * Verifies the Bearer JWT token from the Authorization header and attaches req.user.
 */
export default function authGuard(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Provide a Bearer token.', 401));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError('Authentication token is missing.', 401));
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new AppError('Server JWT configuration is missing.', 500));
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = {
      id: payload.id || payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired.'
        : 'Invalid authentication token.';
    return next(new AppError(message, 401));
  }
}
