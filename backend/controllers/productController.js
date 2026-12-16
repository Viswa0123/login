import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      minPrice,
      maxPrice,
      minRating,
      sort = 'newest',
      featured,
      page = '1',
      limit = '12',
    } = req.query;

    const filter = {};

    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    if (typeof category === 'string' && category.trim() && category !== 'All') {
      filter.category = category.trim();
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (!Number.isNaN(min) && min >= 0) {
        filter.price = { ...filter.price, $gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (!Number.isNaN(max) && max >= 0) {
        filter.price = { ...filter.price, $lte: max };
      }
    }

    if (minRating !== undefined && minRating !== '') {
      const minR = Number(minRating);
      if (!Number.isNaN(minR) && minR >= 0) {
        filter.rating = { $gte: minR };
      }
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { rating: -1, createdAt: -1 },
      newest: { createdAt: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortOption).skip(skip).limit(parsedLimit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      products,
      categories: PRODUCT_CATEGORIES,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const relatedProducts = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    })
      .sort({ rating: -1, createdAt: -1 })
      .limit(4);

    return res.status(200).json({
      success: true,
      product,
      relatedProducts,
    });
  } catch (error) {
    return next(error);
  }
};

const parseProductPayload = (req, isUpdate = false) => {
  const body = req.body || {};
  const payload = {};

  if (!isUpdate || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2) {
      return { error: 'Product name must be at least 2 characters.' };
    }
    payload.name = name;
  }

  if (!isUpdate || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 10) {
      return { error: 'Product description must be at least 10 characters.' };
    }
    payload.description = description;
  }

  if (!isUpdate || body.category !== undefined) {
    if (!PRODUCT_CATEGORIES.includes(body.category)) {
      return { error: `Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}` };
    }
    payload.category = body.category;
  }

  if (!isUpdate || body.price !== undefined) {
    const price = Number(body.price);
    if (Number.isNaN(price) || price < 0) {
      return { error: 'Price must be a valid non-negative number.' };
    }
    payload.price = Math.round(price * 100) / 100;
  }

  if (!isUpdate || body.originalPrice !== undefined) {
    const rawOriginal =
      body.originalPrice === undefined || body.originalPrice === ''
        ? payload.price
        : Number(body.originalPrice);
    if (Number.isNaN(rawOriginal) || rawOriginal < 0) {
      return { error: 'Original price must be a valid non-negative number.' };
    }
    payload.originalPrice = Math.round(rawOriginal * 100) / 100;
  }

  if (
    payload.price !== undefined &&
    payload.originalPrice !== undefined &&
    payload.originalPrice < payload.price
  ) {
    return { error: 'Original price cannot be lower than selling price.' };
  }

  if (!isUpdate || body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      return { error: 'Stock must be a non-negative whole number.' };
    }
    payload.stock = stock;
  }

  if (body.rating !== undefined && body.rating !== '') {
    const rating = Number(body.rating);
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      return { error: 'Rating must be between 0 and 5.' };
    }
    payload.rating = Math.round(rating * 10) / 10;
  }

  if (body.isFeatured !== undefined) {
    payload.isFeatured = body.isFeatured === true || body.isFeatured === 'true';
  }

  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  } else if (!isUpdate || (typeof body.image === 'string' && body.image.trim())) {
    const image = typeof body.image === 'string' ? body.image.trim() : '';
    if (!image) {
      return { error: 'Please provide a product image URL or upload an image file.' };
    }
    payload.image = image;
  }

  return { payload };
};

export const createProduct = async (req, res, next) => {
  try {
    const { payload, error } = parseProductPayload(req, false);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const product = await Product.create(payload);
    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const { payload, error } = parseProductPayload(req, true);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const effectivePrice = payload.price !== undefined ? payload.price : existingProduct.price;
    const effectiveOriginal =
      payload.originalPrice !== undefined ? payload.originalPrice : existingProduct.originalPrice;

    if (effectiveOriginal < effectivePrice) {
      return res.status(400).json({
        success: false,
        message: 'Original price cannot be lower than selling price.',
      });
    }

    Object.assign(existingProduct, payload);
    await existingProduct.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: existingProduct,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    await Cart.updateMany({}, { $pull: { items: { productId: deleted._id } } });

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
