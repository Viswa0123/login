import api from './api';

export const fetchAdminDashboard = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data;
};

export const fetchAdminUsers = async (search = '') => {
  const { data } = await api.get('/admin/users', { params: search ? { search } : {} });
  return data;
};

export const fetchCustomerOrders = async (userId) => {
  const { data } = await api.get(`/admin/users/${userId}/orders`);
  return data;
};

export const toggleUserStatus = async (userId, isActive) => {
  const { data } = await api.put(`/admin/users/${userId}/status`, { isActive });
  return data;
};

export const fetchAdminOrders = async (status = '') => {
  const { data } = await api.get('/admin/orders', { params: status ? { status } : {} });
  return data;
};

export const changeOrderStatus = async (orderId, orderStatus) => {
  const { data } = await api.put(`/admin/orders/${orderId}/status`, { orderStatus });
  return data;
};
