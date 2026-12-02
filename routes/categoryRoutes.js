import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createCategory,
  getCategory,
  listCategories,
  listPublicCategories,
  removeCategory,
  updateCategory
} from '../controllers/categoryController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export const categoryRouter = Router();
export const publicCategoryRouter = Router();

categoryRouter.use(requireAuth, requireAdmin);
categoryRouter.get('/', listCategories);
categoryRouter.get('/:id', [param('id').isMongoId(), validate], getCategory);
categoryRouter.post('/', [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 80 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('image').optional().isString(),
  body('sortOrder').optional().isInt({ min: 0 }),
  body('isActive').optional().isBoolean(),
  validate
], createCategory);
categoryRouter.put('/:id', [
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty().isLength({ max: 80 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('image').optional().isString(),
  body('sortOrder').optional().isInt({ min: 0 }),
  body('isActive').optional().isBoolean(),
  validate
], updateCategory);
categoryRouter.delete('/:id', [param('id').isMongoId(), validate], removeCategory);

publicCategoryRouter.get('/', listPublicCategories);
