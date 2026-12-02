import { Router } from 'express';
import { profitSummary, dailyProfit, salesList, salesSummary } from '../controllers/salesController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/summary', salesSummary);
router.get('/', salesList);
router.get('/profit', profitSummary);
router.get('/profit/daily', dailyProfit);

export default router;
