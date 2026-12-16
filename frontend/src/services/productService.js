import api from './api';

export const fetchProducts = async (params = {}) => {
  const { data } = await api.get('/products', { params });
  return data;
};

export const fetchProductById = async (id) => {
  const { data } = await api.get(`/products/${id}`);
  return data;
};

export const createProduct = async (formDataOrPayload) => {
  const { data } = await api.post('/products', formDataOrPayload);
  return data;
};

export const updateProduct = async (id, formDataOrPayload) => {
  const { data } = await api.put(`/products/${id}`, formDataOrPayload);
  return data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};
