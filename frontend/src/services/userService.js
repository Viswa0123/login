import api from './api';

export const fetchUserProfile = async () => {
  const { data } = await api.get('/users/profile');
  return data;
};

export const updateUserProfile = async (payload) => {
  const { data } = await api.put('/users/profile', payload);
  return data;
};
