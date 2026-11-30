import { apiClient } from './client';
import { LoginResponse } from '../types';

export const loginApi = async (username: string, password: string): Promise<LoginResponse> => {
  const res = await apiClient.post<LoginResponse>('/api/auth/login', { username, password });
  return res.data;
};
