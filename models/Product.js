import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  sellingPrice: { type: Number, required: true, min: 0.01 },
  costPrice: { type: Number, required: true, min: 0 },
  image: { type: String, trim: true, default: '' },
  isAvailable: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

productSchema.index({ categoryId: 1, title: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
productSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('Product', productSchema);
