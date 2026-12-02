import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/apiResponse.js';

export async function deleteCategory(id) {
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found');

  const children = await Product.find({ categoryId: id }).select('title').sort({ title: 1 }).lean();
  if (children.length) {
    throw new ApiError(409, `Cannot delete ${category.name}. Delete its child products first.`, children.map(({ title }) => title));
  }
  await category.deleteOne();
  return category;
}
