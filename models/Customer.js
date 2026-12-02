import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  mobile: { type: String, required: true, trim: true, match: /^[0-9+()\-\s]{6,20}$/ },
  totalOrders: { type: Number, default: 0, min: 0 },
  totalPurchaseAmount: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

customerSchema.index({ mobile: 1 }, { unique: true });

export default mongoose.model('Customer', customerSchema);
