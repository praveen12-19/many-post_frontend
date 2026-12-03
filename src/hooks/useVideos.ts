import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveDraft,
  deleteVideo,
  getVideoAnalytics,
  listVideos,
  regenerateCaptions,
  regenerateDraft,
  rejectDraft,
  reorderQueue,
  skipVideo,
  updateDraft,
} from '../api/videos';
import { PageResponse, UpdateDraftRequest, Video, VideoAnalyticsResponse, VideoStatus } from '../types';

export const VIDEOS_KEY = ['videos'] as const;

export const useVideos = (status?: VideoStatus, page = 0, size = 20) =>
  useQuery<PageResponse<Video>>({
    queryKey: [...VIDEOS_KEY, status ?? 'ALL', page, size],
    queryFn: () => listVideos(status, page, size),
    retry: 2,
    retryDelay: (attempt) => Math.min(4000, 1000 * (attempt + 1)),
  });

export const useVideoAnalytics = (videoId: string | null) => {
  const qc = useQueryClient();
  const [isRefreshingLive, setIsRefreshingLive] = useState(false);

  const query = useQuery<VideoAnalyticsResponse>({
    queryKey: ['video-analytics', videoId],
    queryFn: () => getVideoAnalytics(videoId as string, false),
    enabled: Boolean(videoId),
    staleTime: 15_000,
    retry: 2,
    retryDelay: (attempt) => Math.min(4000, 1000 * (attempt + 1)),
  });

  useEffect(() => {
    if (!videoId) {
      setIsRefreshingLive(false);
      return;
    }

    let cancelled = false;

    const syncLive = async () => {
      if (cancelled) return;
      setIsRefreshingLive(true);
      try {
        const fresh = await getVideoAnalytics(videoId, true);
        if (!cancelled) {
          qc.setQueryData(['video-analytics', videoId], fresh);
          qc.invalidateQueries({ queryKey: ['statsSummary'] });
          qc.invalidateQueries({ queryKey: ['videosStats'] });
        }
      } catch {
        // Keep displaying the fast cached analytics if background live sync fails.
      } finally {
        if (!cancelled) {
          setIsRefreshingLive(false);
        }
      }
    };

    void syncLive();
    const timer = window.setInterval(() => {
      void syncLive();
    }, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [videoId, qc]);

  return {
    ...query,
    isRefreshingLive,
  };
};

export const useDeleteVideo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteVideo(id),
    onMutate: async (deletedId) => {
      await qc.cancelQueries({ queryKey: VIDEOS_KEY });
      const previousQueries = qc.getQueriesData<PageResponse<Video>>({ queryKey: VIDEOS_KEY });
      for (const [key, data] of previousQueries) {
        if (!data || !Array.isArray(data.items)) continue;
        const filtered = data.items.filter((v) => v.id !== deletedId);
        if (filtered.length !== data.items.length) {
          qc.setQueryData<PageResponse<Video>>(key, {
            ...data,
            items: filtered,
            totalElements: Math.max(0, (data.totalElements ?? filtered.length) - 1),
          });
        }
      }
      return { previousQueries };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previousQueries) {
        for (const [key, data] of ctx.previousQueries) {
          qc.setQueryData(key, data);
        }
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useSkipVideo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => skipVideo(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useUpdateDraft = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDraftRequest }) => updateDraft(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useApproveDraft = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, imageSecond }: { id: string; imageSecond?: number | null }) =>
      approveDraft(id, imageSecond),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useRejectDraft = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => rejectDraft(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useRegenerateDraft = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => regenerateDraft(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useRegenerateCaptions = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => regenerateCaptions(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: VIDEOS_KEY }),
  });
};

export const useReorderQueue = () => {
  const qc = useQueryClient();
  const queueKey = [...VIDEOS_KEY, 'APPROVED', 0, 100];

  return useMutation({
    mutationFn: (orderedIds: string[]) => reorderQueue(orderedIds),
    onMutate: async (orderedIds) => {
      await qc.cancelQueries({ queryKey: queueKey });
      const previous = qc.getQueryData<PageResponse<Video>>(queueKey);
      if (previous) {
        const byId = new Map(previous.items.map((v) => [v.id, v]));
        const nextItems = orderedIds
          .map((id, idx): Video | null => {
            const item = byId.get(id);
            return item ? { ...item, queuePosition: idx + 1 } : null;
          })
          .filter((item): item is Video => item !== null);
        qc.setQueryData<PageResponse<Video>>(queueKey, { ...previous, items: nextItems });
      }
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(queueKey, ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: VIDEOS_KEY });
    },
  });
};
