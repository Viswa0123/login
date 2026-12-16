import axios from 'axios';

const normalizeApiBaseUrl = (rawUrl) => {
  const fallback = 'http://localhost:5000/api';
  const trimmed = (rawUrl || fallback).trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

axios.defaults.withCredentials = true;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25000,
});

export const resolveImageUrl = (imagePath) => {
  if (!imagePath) return '/images/products/headphones.svg';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${imagePath}`;
  }
  return imagePath;
};

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message ||
  (error?.message === 'Network Error'
    ? 'Unable to connect to the server. Make sure the backend is running.'
    : fallback);

export const formatPrice = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default api;
