import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const createAdmin = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = await bcrypt.hash(req.body.password, 12);
  const admin = await Admin.create({ name, email, password });

  return sendSuccess(res, {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive
  }, 'Admin created', 201);
});

export const createWaiter = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = await bcrypt.hash(req.body.password, 12);
  const waiter = await Admin.create({ name, email, password, role: 'waiter' });

  return sendSuccess(res, {
    id: waiter.id,
    name: waiter.name,
    email: waiter.email,
    role: waiter.role,
    isActive: waiter.isActive
  }, 'Waiter created', 201);
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const admin = await Admin.findOne({ email }).select('+password');
  if (!admin || !admin.isActive || !(await bcrypt.compare(password, admin.password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  const token = jwt.sign({ sub: admin.id, role: admin.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });
  return sendSuccess(res, {
    token,
    admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role }
  }, 'Login successful');
});

export const logout = asyncHandler(async (req, res) => sendSuccess(res, null, 'Logout successful'));

export const currentAdmin = asyncHandler(async (req, res) => sendSuccess(res, {
  id: req.admin.id,
  name: req.admin.name,
  email: req.admin.email,
  role: req.admin.role
}));
