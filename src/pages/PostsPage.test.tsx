import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PostsPage } from './PostsPage';
import * as postingApi from '../api/posting';

vi.mock('../api/posting', () => ({
  getPlatformStatuses: vi.fn(),
  startYouTubeConnect: vi.fn(),
  disconnectYouTube: vi.fn(),
  runPostNow: vi.fn(),
  getPosts: vi.fn(),
  retryPost: vi.fn(),
}));

describe('PostsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postingApi.getPosts).mockResolvedValue({
      items: [
        {
          id: 'post-1',
          videoId: 'vid-1',
          platform: 'YOUTUBE',
          title: 'Floral Kurti',
          caption: 'Shop now #Shorts',
          platformPostId: 'yt123',
          postUrl: 'https://youtube.com/shorts/yt123',
          status: 'PUBLISHED',
          attempts: 1,
          errorMessage: null,
          publishedAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'post-2',
          videoId: 'vid-1',
          platform: 'INSTAGRAM',
          title: null,
          caption: 'IG Reel',
          platformPostId: null,
          postUrl: null,
          status: 'FAILED',
          attempts: 3,
          errorMessage: 'Token error',
          publishedAt: null,
        },
      ],
      page: 0,
      size: 30,
      totalElements: 2,
      totalPages: 1,
    });
    vi.mocked(postingApi.retryPost).mockResolvedValue({
      id: 'post-2',
      videoId: 'vid-1',
      platform: 'INSTAGRAM',
      title: null,
      caption: 'IG Reel',
      platformPostId: 'ig123',
      postUrl: 'https://instagram.com/reel/ig123',
      status: 'PUBLISHED',
      attempts: 4,
      errorMessage: null,
      publishedAt: '2026-12-01T10:05:00Z',
    });
  });

  it('renders publish history and retries failed posts', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <PostsPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Publish History (2)')).toBeInTheDocument();
    });

    expect(screen.getByText('Floral Kurti')).toBeInTheDocument();
    expect(screen.getByText('Token error')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(postingApi.retryPost).toHaveBeenCalledWith('post-2');
    });
  });
});
