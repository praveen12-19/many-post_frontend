import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  disconnectYouTube,
  getPlatformStatuses,
  getPosts,
  retryPost,
  runPostNow,
} from '../api/posting';

export const usePlatformStatuses = () =>
  useQuery({
    queryKey: ['platformStatuses'],
    queryFn: getPlatformStatuses,
  });

export const useDisconnectYouTube = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => disconnectYouTube(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platformStatuses'] });
    },
  });
};

export const usePosts = (page = 0, size = 20) =>
  useQuery({
    queryKey: ['posts', page, size],
    queryFn: () => getPosts(page, size),
  });

export const useRunPostNow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => runPostNow(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      qc.invalidateQueries({ queryKey: ['videos'] });
    },
  });
};

export const useRetryPost = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => retryPost(postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      qc.invalidateQueries({ queryKey: ['videos'] });
    },
  });
};
