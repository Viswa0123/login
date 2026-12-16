import {
  addItemToCart,
  clearUserCart,
  getFormattedCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cartService.js';

export const getCart = async (req, res, next) => {
  try {
    const cart = await getFormattedCart(req.user._id);
    return res.status(200).json({ success: true, cart });
  } catch (error) {
    return next(error);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body || {};
    const cart = await addItemToCart(req.user._id, productId, quantity);
    return res.status(200).json({
      success: true,
      message: 'Item added to cart.',
      cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body || {};
    const cart = await updateCartItemQuantity(req.user._id, productId, quantity);
    return res.status(200).json({
      success: true,
      message: 'Cart updated.',
      cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeFromCart = async (req, res, next) => {
  try {
    const cart = await removeCartItem(req.user._id, req.params.productId);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart.',
      cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cart = await clearUserCart(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Shopping cart cleared.',
      cart,
    });
  } catch (error) {
    return next(error);
  }
};
