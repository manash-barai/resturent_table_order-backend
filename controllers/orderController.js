import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { changeOrderStatus, createOrder, editOrder } from '../services/orderService.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

function waiterSafeOrder(order) {
  const data = order.toObject();
  delete data.totalCost;
  delete data.grossProfit;
  for (const item of data.items) {
    delete item.costPrice;
    delete item.totalCost;
  }
  return data;
}

function getDateFilter(query) {
  const createdAt = {};
  if (query.from) {
    const from = new Date(query.from);
    if (Number.isNaN(from.getTime())) throw new ApiError(400, 'Invalid from date');
    createdAt.$gte = from;
  }
  if (query.to) {
    const to = new Date(query.to);
    if (Number.isNaN(to.getTime())) throw new ApiError(400, 'Invalid to date');
    to.setHours(23, 59, 59, 999);
    createdAt.$lte = to;
  }
  return Object.keys(createdAt).length ? { createdAt } : {};
}

export const addOrder = asyncHandler(async (req, res) => {
  const order = await createOrder(req.body);
  sendSuccess(res, order, 'Order created', 201);
});

export const updateOrder = asyncHandler(async (req, res) => {
  const order = await editOrder(req.params.id, req.body);
  sendSuccess(res, order, 'Order updated');
});

export const listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const filter = { ...getDateFilter(req.query) };
  if (req.admin.role === 'waiter') {
    filter.orderStatus = 'Pending';
  } else if (req.query.status) {
    filter.orderStatus = req.query.status;
  }
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.search?.trim()) {
    const safeSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { orderNumber: { $regex: safeSearch, $options: 'i' } },
      { customerName: { $regex: safeSearch, $options: 'i' } },
      { customerMobile: { $regex: safeSearch, $options: 'i' } }
    ];
  }
  const query = Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (req.admin.role === 'waiter') {
    query.select('-totalCost -grossProfit -items.costPrice -items.totalCost');
  }
  const [orders, total] = await Promise.all([
    query,
    Order.countDocuments(filter)
  ]);
  sendSuccess(res, { items: orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (req.admin.role === 'waiter' && order.orderStatus !== 'Pending') {
    throw new ApiError(404, 'Order not found');
  }
  sendSuccess(res, req.admin.role === 'waiter' ? waiterSafeOrder(order) : order);
});

export const setOrderStatus = asyncHandler(async (req, res) => {
  const order = await changeOrderStatus(req.params.id, req.body.orderStatus, req.admin);
  const data = req.admin.role === 'waiter' ? waiterSafeOrder(order) : order;
  sendSuccess(res, data, 'Order status updated');
});

export const setPayment = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.paymentMethod !== undefined) updates.paymentMethod = req.body.paymentMethod;
  if (req.body.paymentStatus !== undefined) updates.paymentStatus = req.body.paymentStatus;
  const order = await Order.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!order) throw new ApiError(404, 'Order not found');
  sendSuccess(res, order, 'Payment updated');
});
