import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { collectStatsNow, getStatsSummary } from '../api/stats';

export const useStatsSummary = (days = 7) =>
  useQuery({
    queryKey: ['statsSummary', days],
    queryFn: () => getStatsSummary(days),
    refetchInterval: 60_000,
  });

export const useCollectStats = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => collectStatsNow(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['statsSummary'] });
      qc.invalidateQueries({ queryKey: ['video-analytics'] });
    },
  });
};
