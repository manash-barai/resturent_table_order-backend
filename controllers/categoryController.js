import Category from '../models/Category.js';
import { deleteCategory } from '../services/categoryService.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const listCategories = asyncHandler(async (req, res) => {
  const filter = req.publicMenu ? { isActive: true } : {};
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
  sendSuccess(res, categories);
});

export const listPublicCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  sendSuccess(res, categories);
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  sendSuccess(res, category);
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({
    name: req.body.name,
    description: req.body.description || '',
    image: req.body.image || '',
    sortOrder: Number(req.body.sortOrder) || 0,
    isActive: req.body.isActive ?? true
  });
  sendSuccess(res, category, 'Category created', 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, {
    name: req.body.name,
    description: req.body.description,
    image: req.body.image,
    sortOrder: req.body.sortOrder,
    isActive: req.body.isActive
  }, { new: true, runValidators: true });
  if (!category) throw new ApiError(404, 'Category not found');
  sendSuccess(res, category, 'Category updated');
});

export const removeCategory = asyncHandler(async (req, res) => {
  const category = await deleteCategory(req.params.id);
  sendSuccess(res, { id: category.id }, 'Category deleted');
});
