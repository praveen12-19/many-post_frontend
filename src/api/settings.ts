import { apiClient } from './client';
import { Settings, UpdateSettingsPayload } from '../types';

export const getSettings = async (): Promise<Settings> => {
  const res = await apiClient.get<Settings>('/api/settings');
  return res.data;
};

export const updateSettings = async (payload: UpdateSettingsPayload): Promise<Settings> => {
  const res = await apiClient.put<Settings>('/api/settings', payload);
  return res.data;
};

export const pausePosting = async (): Promise<Settings> => {
  const res = await apiClient.post<Settings>('/api/settings/pause');
  return res.data;
};

export const resumePosting = async (): Promise<Settings> => {
  const res = await apiClient.post<Settings>('/api/settings/resume');
  return res.data;
};
