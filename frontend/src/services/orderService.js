import api from './api';

export const placeOrder = async (shippingAddress) => {
  const { data } = await api.post('/orders', { shippingAddress });
  return data;
};

export const fetchMyOrders = async () => {
  const { data } = await api.get('/orders/my-orders');
  return data;
};

export const fetchOrderById = async (id) => {
  const { data } = await api.get(`/orders/${id}`);
  return data;
};
