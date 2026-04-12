import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const blockSlot = async (userId: string, slotId: string) => {
  const response = await api.post('/slots/block-slot', { user_id: userId, slot_id: slotId });
  return response.data;
};

export const confirmBooking = async (bookingId: string) => {
  const response = await api.post('/slots/confirm-booking', { booking_id: bookingId });
  return response.data;
};

export const recordEntry = async (bookingId: string) => {
  const response = await api.post('/entry-exit/entry', { booking_id: bookingId });
  return response.data;
};

export const recordExit = async (logId: string) => {
  const response = await api.post('/entry-exit/exit', { log_id: logId });
  return response.data;
};

export default api;
