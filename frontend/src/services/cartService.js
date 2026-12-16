import api from './api';

export const fetchCart = async () => {
  const { data } = await api.get('/cart');
  return data;
};

export const addCartItem = async (productId, quantity = 1) => {
  const { data } = await api.post('/cart/add', { productId, quantity });
  return data;
};

export const updateCartItem = async (productId, quantity) => {
  const { data } = await api.put('/cart/update', { productId, quantity });
  return data;
};

export const removeCartItem = async (productId) => {
  const { data } = await api.delete(`/cart/remove/${productId}`);
  return data;
};

export const clearCartItems = async () => {
  const { data } = await api.delete('/cart/clear');
  return data;
};
