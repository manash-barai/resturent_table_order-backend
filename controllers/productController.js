import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 50));
  return { page, limit, skip: (page - 1) * limit };
}

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.categoryId) {
    if (!mongoose.isValidObjectId(req.query.categoryId)) throw new ApiError(400, 'Invalid category id');
    filter.categoryId = req.query.categoryId;
  }
  if (req.publicMenu) {
    filter.isAvailable = true;
    const activeCategories = await Category.find({ isActive: true }).distinct('_id');
    filter.categoryId = req.query.categoryId
      ? { $in: activeCategories, $eq: req.query.categoryId }
      : { $in: activeCategories };
  }
  if (req.query.search?.trim()) {
    const safeSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } }
    ];
  }
  const [products, total] = await Promise.all([
    (req.publicMenu
      ? Product.find(filter).select('-costPrice')
      : Product.find(filter)).sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter)
  ]);
  sendSuccess(res, { items: products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const listPublicProducts = asyncHandler(async (req, res) => {
  req.publicMenu = true;
  return listProducts(req, res);
});

export const getPublicProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isAvailable: true }).select('-costPrice');
  if (!product) throw new ApiError(404, 'Product not found');
  const category = await Category.findOne({ _id: product.categoryId, isActive: true }).select('_id');
  if (!category) throw new ApiError(404, 'Product not found');
  sendSuccess(res, product);
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  sendSuccess(res, product);
});

export const createProduct = asyncHandler(async (req, res) => {
  const categoryId = req.body.categoryId || req.params.categoryId;
  const category = await Category.findById(categoryId);
  if (!category || !category.isActive) throw new ApiError(400, 'Select an active category');
  const product = await Product.create({
    categoryId,
    title: req.body.title,
    description: req.body.description || '',
    sellingPrice: Number(req.body.sellingPrice),
    costPrice: Number(req.body.costPrice),
    image: req.body.image || '',
    isAvailable: req.body.isAvailable ?? true,
    sortOrder: Number(req.body.sortOrder) || 0
  });
  sendSuccess(res, product, 'Product created', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const fields = ['categoryId', 'title', 'description', 'sellingPrice', 'costPrice', 'image', 'isAvailable', 'sortOrder'];
  const updates = Object.fromEntries(fields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  if (updates.categoryId) {
    const category = await Category.findOne({ _id: updates.categoryId, isActive: true });
    if (!category) throw new ApiError(400, 'Select an active category');
  }
  const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!product) throw new ApiError(404, 'Product not found');
  sendSuccess(res, product, 'Product updated');
});

export const updateAvailability = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, {
    isAvailable: Boolean(req.body.isAvailable)
  }, { new: true, runValidators: true });
  if (!product) throw new ApiError(404, 'Product not found');
  sendSuccess(res, product, 'Availability updated');
});

export const removeProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  sendSuccess(res, { id: product.id }, 'Product deleted');
});
