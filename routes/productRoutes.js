import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createProduct,
  getPublicProduct,
  getProduct,
  listProducts,
  listPublicProducts,
  removeProduct,
  updateAvailability,
  updateProduct
} from '../controllers/productController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export const productRouter = Router();
export const publicProductRouter = Router();

productRouter.use(requireAuth, requireAdmin);
productRouter.get('/', listProducts);
productRouter.get('/:id', [param('id').isMongoId(), validate], getProduct);
productRouter.post('/', [
  body('categoryId').isMongoId().withMessage('Valid categoryId is required'),
  body('title').trim().notEmpty().withMessage('Product title is required').isLength({ max: 120 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('sellingPrice').isFloat({ min: 0.01 }).withMessage('Selling price must be greater than zero'),
  body('costPrice').isFloat({ min: 0 }).withMessage('Cost price cannot be negative'),
  body('image').optional().isString(),
  body('isAvailable').optional().isBoolean(),
  body('sortOrder').optional().isInt({ min: 0 }),
  validate
], createProduct);
productRouter.post('/category/:categoryId', [
  param('categoryId').isMongoId(),
  body('title').trim().notEmpty().isLength({ max: 120 }),
  body('sellingPrice').isFloat({ min: 0.01 }),
  body('costPrice').isFloat({ min: 0 }),
  validate
], createProduct);
productRouter.put('/:id', [
  param('id').isMongoId(),
  body('categoryId').optional().isMongoId(),
  body('title').optional().trim().notEmpty().isLength({ max: 120 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('sellingPrice').optional().isFloat({ min: 0.01 }),
  body('costPrice').optional().isFloat({ min: 0 }),
  body('image').optional().isString(),
  body('isAvailable').optional().isBoolean(),
  body('sortOrder').optional().isInt({ min: 0 }),
  validate
], updateProduct);
productRouter.patch('/:id/availability', [
  param('id').isMongoId(),
  body('isAvailable').isBoolean(),
  validate
], updateAvailability);
productRouter.delete('/:id', [param('id').isMongoId(), validate], removeProduct);

publicProductRouter.get('/', listPublicProducts);
publicProductRouter.get('/:id', [param('id').isMongoId(), validate], getPublicProduct);
