import Customer from '../models/Customer.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const filter = {};
  if (req.query.search?.trim()) {
    const q = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ name: { $regex: q, $options: 'i' } }, { mobile: { $regex: q, $options: 'i' } }];
  }
  const [items, total] = await Promise.all([
    Customer.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
    Customer.countDocuments(filter)
  ]);
  sendSuccess(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  sendSuccess(res, customer);
});
