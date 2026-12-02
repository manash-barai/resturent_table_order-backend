import { Router } from 'express';
import { body, param } from 'express-validator';
import { addOrder, getOrder, listOrders, setOrderStatus, setPayment, updateOrder } from '../controllers/orderController.js';
import { requireAdmin, requireAdminOrWaiter, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireAdminOrWaiter, [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.productId').isMongoId().withMessage('Each item requires a valid productId'),
  body('items.*.quantity').isInt({ min: 1, max: 999 }),
  body('customerName').optional().isString().isLength({ max: 120 }),
  body('customerMobile').optional().isString().isLength({ max: 20 }),
  body('customerPhone').optional().isString().isLength({ max: 20 }),
  body('orderType').optional().isIn(['Dine-in', 'Takeaway', 'Delivery']),
  body('discountPercent').optional().isFloat({ min: 0, max: 100 }),
  body('taxEnabled').optional().isBoolean(),
  body('taxRate').optional().isFloat({ min: 0, max: 28 }),
  body('paymentMethod').optional().isIn(['Cash', 'UPI', 'Card']),
  validate
], addOrder);

router.get('/', requireAdminOrWaiter, listOrders);
router.get('/:id', requireAdminOrWaiter, [param('id').isMongoId(), validate], getOrder);
router.put('/:id', requireAdmin, [
  param('id').isMongoId(),
  body('items').isArray({ min: 1 }),
  body('items.*.productId').isMongoId(),
  body('items.*.quantity').isInt({ min: 1, max: 999 }),
  body('customerName').optional().isString().isLength({ max: 120 }),
  body('customerMobile').optional().isString().isLength({ max: 20 }),
  body('customerPhone').optional().isString().isLength({ max: 20 }),
  body('orderType').optional().isIn(['Dine-in', 'Takeaway', 'Delivery']),
  body('discountPercent').optional().isFloat({ min: 0, max: 100 }),
  body('taxEnabled').optional().isBoolean(),
  body('taxRate').optional().isFloat({ min: 0, max: 28 }),
  body('paymentMethod').optional().isIn(['Cash', 'UPI', 'Card']),
  body('notes').optional().isString().isLength({ max: 1000 }),
  validate
], updateOrder);
router.put('/:id/status', requireAdminOrWaiter, [
  param('id').isMongoId(),
  body('orderStatus').isIn(['Pending', 'Completed', 'Cancelled']),
  validate
], setOrderStatus);
router.patch('/:id/payment', requireAdmin, [
  param('id').isMongoId(),
  body('paymentMethod').optional().isIn(['Cash', 'UPI', 'Card']),
  body('paymentStatus').optional().isIn(['Paid', 'Pending']),
  body().custom((_, { req }) => req.body.paymentMethod !== undefined || req.body.paymentStatus !== undefined)
    .withMessage('Provide paymentMethod or paymentStatus'),
  validate
], setPayment);

export default router;
