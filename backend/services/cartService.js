import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { calculateTotals } from '../utils/pricing.js';

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const normalizeAndValidateId = (id, label = 'Product ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, `Invalid ${label}.`);
  }
  return id;
};

export const getFormattedCart = async (userId) => {
  const cart = await Cart.findOne({ userId }).populate('items.productId');

  if (!cart) {
    return {
      items: [],
      ...calculateTotals([]),
    };
  }

  let hasStaleItems = false;
  const dedupedMap = new Map();

  for (const item of cart.items) {
    const product = item.productId;
    if (!product || !product._id) {
      hasStaleItems = true;
      continue;
    }

    const idStr = product._id.toString();
    const existing = dedupedMap.get(idStr);
    const desiredQty = existing ? existing.quantity + item.quantity : item.quantity;
    const clampedQty = product.stock > 0 ? Math.min(desiredQty, product.stock) : 0;

    if (clampedQty <= 0) {
      hasStaleItems = true;
      continue;
    }

    if (existing || clampedQty !== item.quantity) {
      hasStaleItems = true;
    }

    dedupedMap.set(idStr, {
      productId: idStr,
      name: product.name,
      category: product.category,
      image: product.image,
      price: product.price,
      originalPrice: product.originalPrice,
      stock: product.stock,
      quantity: clampedQty,
      lineTotal: Math.round((product.price * clampedQty + Number.EPSILON) * 100) / 100,
    });
  }

  const formattedItems = Array.from(dedupedMap.values());

  if (hasStaleItems) {
    cart.items = formattedItems.map((entry) => ({
      productId: entry.productId,
      quantity: entry.quantity,
    }));
    await cart.save();
  }

  return {
    items: formattedItems,
    ...calculateTotals(formattedItems),
  };
};

export const addItemToCart = async (userId, rawProductId, rawQuantity = 1) => {
  const productId = normalizeAndValidateId(rawProductId, 'product ID');
  const quantity = Number(rawQuantity);

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw createHttpError(400, 'Quantity must be a positive whole number.');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw createHttpError(404, 'Product not found.');
  }
  if (product.stock <= 0) {
    throw createHttpError(409, 'This product is currently out of stock.');
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    if (quantity > product.stock) {
      throw createHttpError(409, `Only ${product.stock} unit(s) available in stock.`);
    }
    cart = await Cart.create({
      userId,
      items: [{ productId: product._id, quantity }],
    });
    return getFormattedCart(userId);
  }

  const existingIndex = cart.items.findIndex(
    (entry) => entry.productId.toString() === product._id.toString()
  );

  if (existingIndex >= 0) {
    const updatedQty = cart.items[existingIndex].quantity + quantity;
    if (updatedQty > product.stock) {
      throw createHttpError(
        409,
        `Cannot add more than available stock (${product.stock} unit(s) available).`
      );
    }
    cart.items[existingIndex].quantity = updatedQty;
  } else {
    if (quantity > product.stock) {
      throw createHttpError(409, `Only ${product.stock} unit(s) available in stock.`);
    }
    cart.items.push({ productId: product._id, quantity });
  }

  await cart.save();
  return getFormattedCart(userId);
};

export const updateCartItemQuantity = async (userId, rawProductId, rawQuantity) => {
  const productId = normalizeAndValidateId(rawProductId, 'product ID');
  const quantity = Number(rawQuantity);

  if (!Number.isInteger(quantity)) {
    throw createHttpError(400, 'Quantity must be a whole number.');
  }

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw createHttpError(404, 'Shopping cart not found.');
  }

  const existingIndex = cart.items.findIndex(
    (entry) => entry.productId.toString() === productId.toString()
  );

  if (existingIndex === -1) {
    throw createHttpError(404, 'Product not found in your cart.');
  }

  if (quantity <= 0) {
    cart.items.splice(existingIndex, 1);
    await cart.save();
    return getFormattedCart(userId);
  }

  const product = await Product.findById(productId);
  if (!product) {
    cart.items.splice(existingIndex, 1);
    await cart.save();
    throw createHttpError(404, 'Product is no longer available.');
  }

  if (quantity > product.stock) {
    throw createHttpError(409, `Only ${product.stock} unit(s) available in stock.`);
  }

  cart.items[existingIndex].quantity = quantity;
  await cart.save();
  return getFormattedCart(userId);
};

export const removeCartItem = async (userId, rawProductId) => {
  const productId = normalizeAndValidateId(rawProductId, 'product ID');
  const cart = await Cart.findOne({ userId });

  if (!cart) {
    return getFormattedCart(userId);
  }

  cart.items = cart.items.filter(
    (entry) => entry.productId.toString() !== productId.toString()
  );
  await cart.save();
  return getFormattedCart(userId);
};

export const clearUserCart = async (userId) => {
  await Cart.findOneAndUpdate({ userId }, { $set: { items: [] } }, { new: true });
  return {
    items: [],
    ...calculateTotals([]),
  };
};
