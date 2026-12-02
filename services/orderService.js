import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/apiResponse.js';

function calculateTotals(items, discountPercent, taxEnabled, taxRate) {
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const totalCost = items.reduce((sum, item) => sum + item.totalCost, 0);
  const discount = Math.round(subtotal * discountPercent) / 100;
  const taxableAmount = Math.max(0, subtotal - discount);
  const taxAmount = taxEnabled ? Math.round(taxableAmount * taxRate) / 100 : 0;
  const totalAmount = Math.round(taxableAmount + taxAmount);
  const cgstAmount = Math.round((taxAmount / 2) * 100) / 100;
  const sgstAmount = Math.round((taxAmount - cgstAmount) * 100) / 100;

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    cgstAmount,
    sgstAmount,
    totalAmount,
    totalCost: Number(totalCost.toFixed(2)),
    grossProfit: Number((totalAmount - totalCost).toFixed(2))
  };
}

function normalizeOrderItems(items, products, categoryNames) {
  const byId = new Map(products.map((product) => [String(product._id), product]));
  const quantities = new Map();
  for (const item of items) {
    const id = String(item.productId || item.id || '');
    const quantity = Number(item.quantity);
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid product id');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      throw new ApiError(400, 'Item quantity must be an integer between 1 and 999');
    }
    quantities.set(id, (quantities.get(id) || 0) + quantity);
  }

  return [...quantities.entries()].map(([id, quantity]) => {
    if (quantity > 999) throw new ApiError(400, 'Combined item quantity cannot exceed 999');
    const product = byId.get(id);
    if (!product) throw new ApiError(400, 'One or more products do not exist');
    if (!product.isAvailable) throw new ApiError(409, `${product.title} is currently unavailable`);
    const subtotal = Number((product.sellingPrice * quantity).toFixed(2));
    const totalCost = Number((product.costPrice * quantity).toFixed(2));
    return {
      productId: product._id,
      productName: product.title,
      categoryName: categoryNames.get(String(product.categoryId)) || '',
      quantity,
      sellingPrice: product.sellingPrice,
      costPrice: product.costPrice,
      subtotal,
      totalCost
    };
  });
}

export async function createOrder(payload) {
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new ApiError(400, 'At least one order item is required');
  }

  const discountPercent = Number(payload.discountPercent ?? 0);
  const taxRate = Number(payload.taxRate ?? 0);
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new ApiError(400, 'Discount must be between 0 and 100 percent');
  }
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 28) {
    throw new ApiError(400, 'Tax rate must be between 0 and 28 percent');
  }

  const productIds = [...new Set(payload.items.map((item) => String(item.productId || item.id || '')))];
  if (productIds.some((id) => !mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid product id');
  const products = await Product.find({ _id: { $in: productIds } });
  const activeCategories = await Category.find({
    _id: { $in: products.map((product) => product.categoryId) },
    isActive: true
  }).select('_id name').lean();
  const categoryNames = new Map(activeCategories.map((category) => [String(category._id), category.name]));
  if (products.some((product) => !categoryNames.has(String(product.categoryId)))) {
    throw new ApiError(409, 'One or more products belong to an inactive category');
  }
  const items = normalizeOrderItems(payload.items, products, categoryNames);
  const taxEnabled = Boolean(payload.taxEnabled);
  const totals = calculateTotals(items, discountPercent, taxEnabled, taxRate);
  const mobile = String(payload.customerMobile || payload.customerPhone || '').trim();
  const customerName = String(payload.customerName || '').trim() || 'Walk-in Customer';

  const session = await mongoose.startSession();
  let createdOrder;
  try {
    await session.withTransaction(async () => {
      let customerId = null;
      if (mobile) {
        const customer = await Customer.findOneAndUpdate(
          { mobile },
          {
            $set: { name: customerName },
            $inc: { totalOrders: 1, totalPurchaseAmount: totals.totalAmount }
          },
          { new: true, upsert: true, setDefaultsOnInsert: true, session }
        );
        customerId = customer._id;
      }

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayCount = await Order.countDocuments({ createdAt: { $gte: todayStart } }).session(session);
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const tokenNumber = `T-${String(todayCount + 1).padStart(2, '0')}`;
      const [order] = await Order.create([{
        orderNumber,
        tokenNumber,
        customerId,
        customerName,
        customerMobile: mobile,
        orderType: payload.orderType || 'Dine-in',
        tableNumber: payload.orderType === 'Dine-in' ? String(payload.tableNumber || '').trim() : '',
        items,
        discountPercent,
        taxEnabled,
        taxRate: taxEnabled ? taxRate : 0,
        paymentMethod: payload.paymentMethod || 'Cash',
        paymentStatus: 'Pending',
        orderStatus: 'Pending',
        notes: String(payload.notes || '').trim(),
        ...totals
      }], { session });
      createdOrder = order;
    });
  } finally {
    await session.endSession();
  }
  return createdOrder;
}

export async function editOrder(orderId, payload) {
  const existing = await Order.findById(orderId);
  if (!existing) throw new ApiError(404, 'Order not found');
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new ApiError(400, 'At least one order item is required');
  }

  const discountPercent = Number(payload.discountPercent ?? existing.discountPercent ?? 0);
  const taxRate = Number(payload.taxRate ?? existing.taxRate ?? 0);
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new ApiError(400, 'Discount must be between 0 and 100 percent');
  }
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 28) {
    throw new ApiError(400, 'Tax rate must be between 0 and 28 percent');
  }

  const productIds = [...new Set(payload.items.map((item) => String(item.productId || item.id || '')))];
  if (productIds.some((id) => !mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid product id');
  const products = await Product.find({ _id: { $in: productIds } });
  const activeCategories = await Category.find({
    _id: { $in: products.map((product) => product.categoryId) },
    isActive: true
  }).select('_id name').lean();
  const categoryNames = new Map(activeCategories.map((category) => [String(category._id), category.name]));
  if (products.some((product) => !categoryNames.has(String(product.categoryId)))) {
    throw new ApiError(409, 'One or more products belong to an inactive category');
  }
  const items = normalizeOrderItems(payload.items, products, categoryNames);
  const taxEnabled = Boolean(payload.taxEnabled ?? existing.taxEnabled);
  const totals = calculateTotals(items, discountPercent, taxEnabled, taxRate);
  const session = await mongoose.startSession();
  let updatedOrder;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) throw new ApiError(404, 'Order not found');
      const mobile = String(payload.customerMobile || payload.customerPhone || '').trim();
      const customerName = String(payload.customerName || '').trim() || 'Walk-in Customer';
      const previousCustomerId = order.customerId;
      const previousCustomerMobile = order.customerMobile;

      if (previousCustomerId && mobile !== previousCustomerMobile) {
        await Customer.findByIdAndUpdate(previousCustomerId, {
          $inc: { totalOrders: -1, totalPurchaseAmount: -order.totalAmount }
        }, { session });
        order.customerId = null;
      }

      if (mobile) {
        const customer = await Customer.findOne({ mobile }).session(session);
        if (customer) {
          const sameCustomer = previousCustomerId && String(previousCustomerId) === String(customer._id);
          await Customer.updateOne(
            { _id: customer._id },
            {
              $set: { name: customerName },
              $inc: {
                totalOrders: sameCustomer ? 0 : 1,
                totalPurchaseAmount: sameCustomer ? totals.totalAmount - order.totalAmount : totals.totalAmount
              }
            },
            { session }
          );
          order.customerId = customer._id;
        } else {
          const [customer] = await Customer.create([{
            name: customerName,
            mobile,
            totalOrders: 1,
            totalPurchaseAmount: totals.totalAmount
          }], { session });
          order.customerId = customer._id;
        }
      } else if (previousCustomerId && mobile !== previousCustomerMobile) {
        order.customerId = null;
      }

      order.customerName = customerName;
      order.customerMobile = mobile;
      order.orderType = payload.orderType || order.orderType;
      order.tableNumber = payload.orderType === 'Dine-in' ? String(payload.tableNumber || '').trim() : '';
      order.items = items;
      order.discountPercent = discountPercent;
      order.taxEnabled = taxEnabled;
      order.taxRate = taxEnabled ? taxRate : 0;
      order.paymentMethod = payload.paymentMethod || order.paymentMethod;
      order.notes = String(payload.notes || '').trim();
      Object.assign(order, totals);
      await order.save({ session });
      updatedOrder = order;
    });
  } finally {
    await session.endSession();
  }
  return updatedOrder;
}

export async function changeOrderStatus(orderId, status, staff) {
  const allowed = ['Pending', 'Completed', 'Cancelled'];
  if (!allowed.includes(status)) throw new ApiError(400, 'Invalid order status');

  if (staff.role === 'waiter') {
    if (status !== 'Completed') throw new ApiError(403, 'Waiters can only complete orders');
    const order = await Order.findOneAndUpdate(
      { _id: orderId, orderStatus: 'Pending' },
      {
        $set: {
          orderStatus: 'Completed',
          completedBy: staff._id,
          completedByName: staff.name,
          completedAt: new Date()
        }
      },
      { new: true, runValidators: true }
    );
    if (!order) {
      if (!await Order.exists({ _id: orderId })) throw new ApiError(404, 'Order not found');
      throw new ApiError(409, 'Only pending orders can be completed');
    }
    return order;
  }

  const updates = { orderStatus: status };
  if (status === 'Completed') {
    updates.completedBy = staff._id;
    updates.completedByName = staff.name;
    updates.completedAt = new Date();
  }
  const order = await Order.findByIdAndUpdate(orderId, updates, { new: true, runValidators: true });
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
}

