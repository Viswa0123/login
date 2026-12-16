import crypto from 'crypto';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { calculateTotals } from '../utils/pricing.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const validateShippingAddress = (rawAddress = {}) => {
  const fullName = typeof rawAddress.fullName === 'string' ? rawAddress.fullName.trim() : '';
  const email = typeof rawAddress.email === 'string' ? rawAddress.email.trim().toLowerCase() : '';
  const phone = typeof rawAddress.phone === 'string' ? rawAddress.phone.trim() : '';
  const houseAddress =
    typeof rawAddress.houseAddress === 'string' ? rawAddress.houseAddress.trim() : '';
  const city = typeof rawAddress.city === 'string' ? rawAddress.city.trim() : '';
  const state = typeof rawAddress.state === 'string' ? rawAddress.state.trim() : '';
  const postalCode =
    typeof rawAddress.postalCode === 'string' ? rawAddress.postalCode.trim() : '';

  if (fullName.length < 2) throw createHttpError(400, 'Full name is required.');
  if (!EMAIL_REGEX.test(email)) throw createHttpError(400, 'Valid email address is required.');
  if (!PHONE_REGEX.test(phone)) throw createHttpError(400, 'Valid phone number is required.');
  if (houseAddress.length < 4) throw createHttpError(400, 'House/street address is required.');
  if (city.length < 2) throw createHttpError(400, 'City is required.');
  if (state.length < 2) throw createHttpError(400, 'State is required.');
  if (postalCode.length < 3) throw createHttpError(400, 'Postal code is required.');

  return { fullName, email, phone, houseAddress, city, state, postalCode };
};

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
};

const runOrderCreation = async ({ userId, shippingAddress, session = null }) => {
  const cartQuery = Cart.findOne({ userId });
  const cart = session ? await cartQuery.session(session) : await cartQuery;

  if (!cart || !cart.items || cart.items.length === 0) {
    throw createHttpError(400, 'Your shopping cart is empty.');
  }

  const decremented = [];
  const orderItems = [];

  try {
    for (const item of cart.items) {
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        throw createHttpError(400, 'Invalid item quantity in cart.');
      }

      const productQuery = Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true, ...(session ? { session } : {}) }
      );
      const updatedProduct = await productQuery;

      if (!updatedProduct) {
        const existsQuery = Product.findById(item.productId);
        const existingProduct = session ? await existsQuery.session(session) : await existsQuery;
        if (!existingProduct) {
          throw createHttpError(404, 'A product in your cart is no longer available.');
        }
        throw createHttpError(
          409,
          `Insufficient stock for "${existingProduct.name}". Available: ${existingProduct.stock}.`
        );
      }

      decremented.push({ productId: updatedProduct._id, quantity: qty });
      orderItems.push({
        productId: updatedProduct._id,
        productName: updatedProduct.name,
        price: updatedProduct.price,
        quantity: qty,
        image: updatedProduct.image,
      });
    }

    const { subtotal, shippingCharge, totalAmount } = calculateTotals(orderItems);

    const orderPayload = {
      orderNumber: generateOrderNumber(),
      userId,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingCharge,
      totalAmount,
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      orderStatus: 'PLACED',
    };

    let createdOrder;
    if (session) {
      const [doc] = await Order.create([orderPayload], { session });
      createdOrder = doc;
    } else {
      createdOrder = await Order.create(orderPayload);
    }

    cart.items = [];
    await cart.save(session ? { session } : undefined);

    return createdOrder;
  } catch (error) {
    if (!session && decremented.length > 0) {
      for (const rollbackItem of decremented) {
        await Product.updateOne(
          { _id: rollbackItem.productId },
          { $inc: { stock: rollbackItem.quantity } }
        );
      }
    }
    throw error;
  }
};

const isUnsupportedTransactionError = (error) =>
  error?.code === 20 ||
  /Transaction numbers are only allowed on a replica set/i.test(error?.message || '') ||
  /does not support transactions/i.test(error?.message || '');

export const createOrderFromCart = async ({ userId, shippingAddress: rawAddress }) => {
  const shippingAddress = validateShippingAddress(rawAddress);
  const session = await mongoose.startSession();

  try {
    let createdOrder = null;
    await session.withTransaction(async () => {
      createdOrder = await runOrderCreation({ userId, shippingAddress, session });
    });
    return createdOrder;
  } catch (error) {
    if (isUnsupportedTransactionError(error)) {
      return runOrderCreation({ userId, shippingAddress, session: null });
    }
    throw error;
  } finally {
    await session.endSession();
  }
};
