import { Router } from 'express';
import { body } from 'express-validator';
import { createAdmin, createWaiter, currentAdmin, login, logout } from '../controllers/authController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/admins', requireAuth, requireAdmin, [
  body('name').isString().withMessage('Name is required').trim().notEmpty().isLength({ max: 120 }),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().withMessage('Password is required').isLength({ min: 12 })
    .withMessage('Password must be at least 12 characters')
], validate, createAdmin);
router.post('/waiters', requireAuth, requireAdmin, [
  body('name').isString().withMessage('Name is required').trim().notEmpty().isLength({ max: 120 }),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().withMessage('Password is required').isLength({ min: 12 })
    .withMessage('Password must be at least 12 characters')
], validate, createWaiter);
router.post('/login', [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate
], login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, currentAdmin);

export default router;
