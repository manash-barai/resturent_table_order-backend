import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true, trim: true },
  categoryName: { type: String, trim: true, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  sellingPrice: { type: Number, required: true, min: 0 },
  costPrice: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 },
  totalCost: { type: Number, required: true, min: 0 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  tokenNumber: { type: String, default: '' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
  customerName: { type: String, trim: true, default: 'Walk-in Customer' },
  customerMobile: { type: String, trim: true, default: '' },
  orderType: { type: String, enum: ['Dine-in', 'Takeaway', 'Delivery'], default: 'Dine-in' },
  tableNumber: { type: String, trim: true, default: '' },
  items: { type: [orderItemSchema], validate: [(items) => items.length > 0, 'Order must contain at least one item'] },
  subtotal: { type: Number, required: true, min: 0 },
  discountPercent: { type: Number, default: 0, min: 0, max: 100 },
  discount: { type: Number, default: 0, min: 0 },
  taxEnabled: { type: Boolean, default: false },
  taxRate: { type: Number, default: 0, min: 0, max: 28 },
  taxAmount: { type: Number, default: 0, min: 0 },
  cgstAmount: { type: Number, default: 0, min: 0 },
  sgstAmount: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  totalCost: { type: Number, required: true, min: 0 },
  grossProfit: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Card'], default: 'Cash' },
  paymentStatus: { type: String, enum: ['Paid', 'Pending'], default: 'Pending' },
  orderStatus: { type: String, enum: ['Pending', 'Completed', 'Cancelled'], default: 'Pending' },
  completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  completedByName: { type: String, trim: true, default: '' },
  completedAt: { type: Date, default: null },
  notes: { type: String, trim: true, maxlength: 1000, default: '' }
}, { timestamps: true });

orderSchema.index({ createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });

export default mongoose.model('Order', orderSchema);
