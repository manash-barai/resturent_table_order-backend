import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { ApiError, asyncHandler } from '../utils/apiResponse.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const admin = await Admin.findById(payload.sub).select('-password');
  if (!admin || !admin.isActive) throw new ApiError(401, 'Admin account is unavailable');
  req.admin = admin;
  next();
});

export function requireAdmin(req, res, next) {
  if (req.admin?.role !== 'admin') {
    return next(new ApiError(403, 'Administrator access required'));
  }
  next();
}

export function requireAdminOrWaiter(req, res, next) {
  if (!['admin', 'waiter'].includes(req.admin?.role)) {
    return next(new ApiError(403, 'Staff access required'));
  }
  next();
}
