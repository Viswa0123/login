import express from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from '../controllers/productController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { uploadProductImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/:id', getProductById);

router.post('/', protect, requireAdmin, uploadProductImage.single('imageFile'), createProduct);
router.put('/:id', protect, requireAdmin, uploadProductImage.single('imageFile'), updateProduct);
router.delete('/:id', protect, requireAdmin, deleteProduct);

export default router;
