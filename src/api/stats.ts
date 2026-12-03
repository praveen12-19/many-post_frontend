import { apiClient } from './client';
import { CollectStatsResponse, StatsSummaryResponse, VideoStatsOverview } from '../types';

export const getStatsSummary = async (days = 7) => {
  const { data } = await apiClient.get<StatsSummaryResponse>('/api/stats/summary', {
    params: { days },
  });
  return data;
};

export const getVideosStatsOverview = async () => {
  const { data } = await apiClient.get<VideoStatsOverview[]>('/api/stats/videos');
  return data;
};

export const collectStatsNow = async () => {
  const { data } = await apiClient.post<CollectStatsResponse>('/api/stats/collect');
  return data;
};
