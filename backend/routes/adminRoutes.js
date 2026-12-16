import express from 'express';
import {
  getAllOrders,
  getAllUsers,
  getDashboardStats,
  getUserOrderHistory,
  updateOrderStatus,
  updateUserStatus,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.get('/users/:id/orders', getUserOrderHistory);
router.put('/users/:id/status', updateUserStatus);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

export default router;
