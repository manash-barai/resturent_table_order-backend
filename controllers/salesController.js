import Order from '../models/Order.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

function periodMatch(query) {
  const createdAt = {};
  if (query.from) {
    createdAt.$gte = new Date(query.from);
    if (Number.isNaN(createdAt.$gte.getTime())) throw new ApiError(400, 'Invalid from date');
  }
  if (query.to) {
    createdAt.$lte = new Date(query.to);
    if (Number.isNaN(createdAt.$lte.getTime())) throw new ApiError(400, 'Invalid to date');
    createdAt.$lte.setHours(23, 59, 59, 999);
  }
  return {
    orderStatus: { $ne: 'Cancelled' },
    paymentStatus: 'Paid',
    ...(Object.keys(createdAt).length ? { createdAt } : {})
  };
}

export const salesSummary = asyncHandler(async (req, res) => {
  const match = periodMatch(req.query);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [summary, todayData, monthData, totalOrders] = await Promise.all([
    Order.aggregate([
      { $match: match },
      { $group: { _id: null, totalSales: { $sum: '$totalAmount' }, totalCost: { $sum: '$totalCost' }, orders: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: { ...match, createdAt: { $gte: today } } },
      { $group: { _id: null, sales: { $sum: '$totalAmount' }, profit: { $sum: '$grossProfit' }, orders: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: { ...match, createdAt: { $gte: monthStart } } },
      { $group: { _id: null, sales: { $sum: '$totalAmount' }, profit: { $sum: '$grossProfit' }, orders: { $sum: 1 } } }
    ]),
    Order.countDocuments({})
  ]);
  const totals = summary[0] || { totalSales: 0, totalCost: 0, orders: 0 };
  const todayTotals = todayData[0] || { sales: 0, profit: 0, orders: 0 };
  const monthTotals = monthData[0] || { sales: 0, profit: 0, orders: 0 };
  sendSuccess(res, {
    totalOrders: totals.orders,
    totalSales: totals.totalSales,
    totalRevenue: totals.totalSales,
    totalCost: totals.totalCost,
    grossProfit: Number((totals.totalSales - totals.totalCost).toFixed(2)),
    todaySales: todayTotals.sales,
    todayProfit: todayTotals.profit,
    todayOrders: todayTotals.orders,
    monthlySales: monthTotals.sales,
    monthlyProfit: monthTotals.profit,
    monthlyOrders: monthTotals.orders,
    allOrders: totalOrders
  });
});

export const salesList = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const filter = periodMatch(req.query);
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.search?.trim()) {
    const q = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { orderNumber: { $regex: q, $options: 'i' } },
      { customerName: { $regex: q, $options: 'i' } },
      { customerMobile: { $regex: q, $options: 'i' } }
    ];
  }
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter)
  ]);
  sendSuccess(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const profitSummary = asyncHandler(async (req, res) => {
  const match = periodMatch(req.query);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [all, daily, monthly] = await Promise.all([
    Order.aggregate([{ $match: match }, { $group: {
      _id: null,
      revenue: { $sum: '$totalAmount' },
      cost: { $sum: '$totalCost' },
      profit: { $sum: '$grossProfit' },
      orders: { $sum: 1 },
      quantity: { $sum: { $sum: '$items.quantity' } }
    } }]),
    Order.aggregate([{ $match: { ...match, createdAt: { $gte: today } } }, { $group: {
      _id: null, revenue: { $sum: '$totalAmount' }, cost: { $sum: '$totalCost' }, profit: { $sum: '$grossProfit' }
    } }]),
    Order.aggregate([{ $match: { ...match, createdAt: { $gte: monthStart } } }, { $group: {
      _id: null, revenue: { $sum: '$totalAmount' }, cost: { $sum: '$totalCost' }, profit: { $sum: '$grossProfit' }
    } }])
  ]);
  sendSuccess(res, {
    total: all[0] || { revenue: 0, cost: 0, profit: 0, orders: 0, quantity: 0 },
    today: daily[0] || { revenue: 0, cost: 0, profit: 0 },
    month: monthly[0] || { revenue: 0, cost: 0, profit: 0 }
  });
});

export const dailyProfit = asyncHandler(async (req, res) => {
  const match = periodMatch(req.query);
  const days = await Order.aggregate([
    { $match: match },
    { $group: {
      _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
      orders: { $sum: 1 },
      revenue: { $sum: '$totalAmount' },
      cost: { $sum: '$totalCost' },
      profit: { $sum: '$grossProfit' }
    } },
    { $sort: { _id: -1 } },
    { $limit: 366 }
  ]);
  sendSuccess(res, days);
});
