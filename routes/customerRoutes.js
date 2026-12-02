import { Router } from 'express';
import { getCustomer, listCustomers } from '../controllers/customerController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/', listCustomers);
router.get('/:id', getCustomer);

export default router;
