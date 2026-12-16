import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/api';
import {
  addCartItem,
  clearCartItems,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from '../services/cartService';
import { CartContext } from './contexts';

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  totalQuantity: 0,
  shippingCharge: 0,
  totalAmount: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showSuccess, showError, showInfo } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [manualLoading, setManualLoading] = useState(false);
  const [loadedForAuth, setLoadedForAuth] = useState(false);

  const cartLoading = manualLoading || (isAuthenticated && !loadedForAuth);

  const loadCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setLoadedForAuth(false);
      return EMPTY_CART;
    }
    setManualLoading(true);
    try {
      const data = await fetchCart();
      setCart(data.cart || EMPTY_CART);
      setLoadedForAuth(true);
      return data.cart || EMPTY_CART;
    } catch {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    } finally {
      setManualLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;

    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        if (active) {
          setCart(EMPTY_CART);
          setManualLoading(false);
          setLoadedForAuth(false);
        }
      });
      return () => {
        active = false;
      };
    }

    fetchCart()
      .then((data) => {
        if (active) setCart(data.cart || EMPTY_CART);
      })
      .catch(() => {
        if (active) setCart(EMPTY_CART);
      })
      .finally(() => {
        if (active) setLoadedForAuth(true);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const addToCart = useCallback(
    async (productId, quantity = 1) => {
      if (!isAuthenticated) {
        showInfo('Please sign in to add items to your cart.');
        return null;
      }
      try {
        const data = await addCartItem(productId, quantity);
        setCart(data.cart);
        showSuccess('Added to your shopping cart.');
        return data.cart;
      } catch (error) {
        showError(extractErrorMessage(error, 'Could not add item to cart.'));
        throw error;
      }
    },
    [isAuthenticated, showSuccess, showError, showInfo]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      try {
        const data = await updateCartItem(productId, quantity);
        setCart(data.cart);
        return data.cart;
      } catch (error) {
        showError(extractErrorMessage(error, 'Failed to update cart quantity.'));
        throw error;
      }
    },
    [showError]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      try {
        const data = await removeCartItem(productId);
        setCart(data.cart);
        showInfo('Item removed from cart.');
        return data.cart;
      } catch (error) {
        showError(extractErrorMessage(error, 'Failed to remove item.'));
        throw error;
      }
    },
    [showInfo, showError]
  );

  const clearCart = useCallback(
    async (silent = false) => {
      try {
        const data = await clearCartItems();
        setCart(data.cart || EMPTY_CART);
        if (!silent) showInfo('Shopping cart cleared.');
      } catch (error) {
        if (!silent) showError(extractErrorMessage(error, 'Failed to clear cart.'));
      }
    },
    [showInfo, showError]
  );

  const resetLocalCart = useCallback(() => {
    setCart(EMPTY_CART);
    setLoadedForAuth(false);
  }, []);

  const value = useMemo(
    () => ({
      cart,
      cartLoading,
      loadCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      resetLocalCart,
    }),
    [cart, cartLoading, loadCart, addToCart, updateQuantity, removeFromCart, clearCart, resetLocalCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
