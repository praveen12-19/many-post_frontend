import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSettings, pausePosting, resumePosting, updateSettings } from '../api/settings';
import { Settings, UpdateSettingsPayload } from '../types';

export const SETTINGS_KEY = ['settings'] as const;

export const useSettings = () =>
  useQuery<Settings>({
    queryKey: SETTINGS_KEY,
    queryFn: getSettings,
  });

export const useUpdateSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSettingsPayload) => updateSettings(payload),
    onSuccess: (data) => qc.setQueryData(SETTINGS_KEY, data),
  });
};

export const useTogglePause = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (pause: boolean) => (pause ? pausePosting() : resumePosting()),
    onSuccess: (data) => qc.setQueryData(SETTINGS_KEY, data),
  });
};
