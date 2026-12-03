import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { collectStatsNow, getStatsSummary, getVideosStatsOverview } from '../api/stats';

export const useStatsSummary = (days = 7) =>
  useQuery({
    queryKey: ['statsSummary', days],
    queryFn: () => getStatsSummary(days),
    refetchInterval: 60_000,
    retry: 2,
  });

export const useVideosStatsOverview = () =>
  useQuery({
    queryKey: ['videosStats'],
    queryFn: () => getVideosStatsOverview(),
    refetchInterval: 60_000,
    retry: 2,
  });

export const useCollectStats = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => collectStatsNow(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['statsSummary'] });
      qc.invalidateQueries({ queryKey: ['videosStats'] });
      qc.invalidateQueries({ queryKey: ['video-analytics'] });
    },
  });
};
