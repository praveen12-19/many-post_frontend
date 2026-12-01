import { apiClient } from './client';
import {
  PageResponse,
  PlatformConnectionStatus,
  PostRecord,
  RunNowResponse,
  YouTubeConnectStartResponse,
} from '../types';

export const getPlatformStatuses = async () => {
  const { data } = await apiClient.get<PlatformConnectionStatus[]>('/api/platforms/status');
  return data;
};

export const startYouTubeConnect = async (frontendOrigin: string) => {
  const { data } = await apiClient.get<YouTubeConnectStartResponse>('/api/connect/youtube/start', {
    params: { frontendOrigin },
  });
  return data;
};

export const disconnectYouTube = async () => {
  await apiClient.delete('/api/platforms/youtube');
};

export const runPostNow = async () => {
  const { data } = await apiClient.post<RunNowResponse>('/api/posting/run-now');
  return data;
};

export const getPosts = async (page = 0, size = 20) => {
  const { data } = await apiClient.get<PageResponse<PostRecord>>('/api/posts', {
    params: { page, size },
  });
  return data;
};

export const retryPost = async (postId: string) => {
  const { data } = await apiClient.post<PostRecord>(`/api/posts/${postId}/retry`);
  return data;
};
