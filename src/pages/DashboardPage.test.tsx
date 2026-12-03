import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardPage } from './DashboardPage';
import * as settingsApi from '../api/settings';
import * as videosApi from '../api/videos';
import * as statsApi from '../api/stats';

vi.mock('../api/settings', () => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  pausePosting: vi.fn(),
  resumePosting: vi.fn(),
}));

vi.mock('../api/stats', () => ({
  getStatsSummary: vi.fn(),
  getVideosStatsOverview: vi.fn(),
  collectStatsNow: vi.fn(),
}));

vi.mock('../api/videos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/videos')>();
  return {
    ...actual,
    listVideos: vi.fn(),
    getVideoAnalytics: vi.fn(),
  };
});

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(settingsApi.getSettings).mockResolvedValue({
      postsPerDay: 1,
      postTimes: ['19:00'],
      todayOverride: null,
      todayOverrideDate: null,
      paused: false,
      brandHandle: '@meesho',
      captionLanguage: 'en',
      categories: ['Kurtis'],
      genders: ['Women'],
      imageSecond: 2.0,
      autoPublish: false,
      platformsEnabled: ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'],
      reportTime: '21:30',
      lowQueueThreshold: 2,
    });

    vi.mocked(statsApi.getStatsSummary).mockResolvedValue({
      days: 7,
      totalViews: 2500,
      totalLikes: 190,
      totalComments: 22,
      totalPublishedPosts: 3,
      platforms: [
        { platform: 'YOUTUBE', publishedPosts: 1, views: 1000, likes: 70, comments: 8, followers: 500, followerDelta: 15 },
        { platform: 'INSTAGRAM', publishedPosts: 1, views: 1200, likes: 95, comments: 11, followers: 1400, followerDelta: 25 },
        { platform: 'FACEBOOK', publishedPosts: 1, views: 300, likes: 25, comments: 3, followers: 320, followerDelta: 5 },
      ],
      topPosts: [],
      followerTrend: [],
    });

    vi.mocked(statsApi.getVideosStatsOverview).mockResolvedValue([
      {
        videoId: 'vid-1',
        totalViews: 1840,
        totalLikes: 125,
        totalComments: 17,
        platforms: [
          { platform: 'YOUTUBE', postStatus: 'PUBLISHED', views: 640, likes: 40, comments: 5 },
          { platform: 'INSTAGRAM', postStatus: 'PUBLISHED', views: 1200, likes: 85, comments: 12 },
          { platform: 'FACEBOOK', postStatus: 'NOT_POSTED', views: 0, likes: 0, comments: 0 },
        ],
      },
    ]);

    vi.mocked(videosApi.listVideos).mockResolvedValue({
      items: [
        {
          id: 'vid-1',
          storageKey: 'videos/vid-1',
          publicUrl: 'https://res.cloudinary.com/demo/video/upload/videos/vid-1.mp4',
          affiliateLink: 'https://meesho.com/1',
          note: 'Kurti Reel',
          productName: 'Floral Kurti',
          category: 'Kurtis',
          gender: 'Women',
          description: null,
          imageKey: null,
          imageUrl: null,
          imageSecond: 2.0,
          durationSec: 15,
          status: 'POSTED',
          queuePosition: null,
          createdAt: '2026-12-01T06:00:00Z',
          approvedAt: null,
          postedAt: '2026-12-01T07:00:00Z',
        },
        {
          id: 'vid-2',
          storageKey: 'videos/vid-2',
          publicUrl: 'https://res.cloudinary.com/demo/video/upload/videos/vid-2.mp4',
          affiliateLink: 'https://meesho.com/2',
          note: 'Casual Dress',
          productName: 'Queued Casual Dress',
          category: 'Dresses',
          gender: 'Women',
          description: null,
          imageKey: null,
          imageUrl: null,
          imageSecond: 2.0,
          durationSec: 15,
          status: 'APPROVED',
          queuePosition: 1,
          createdAt: '2026-12-02T06:00:00Z',
          approvedAt: '2026-12-02T06:05:00Z',
          postedAt: null,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });

    vi.mocked(videosApi.getVideoAnalytics).mockResolvedValue({
      videoId: 'vid-1',
      productName: 'Floral Kurti',
      storageKey: 'videos/vid-1',
      publicUrl: 'https://res.cloudinary.com/demo/video/upload/videos/vid-1.mp4',
      videoStatus: 'POSTED',
      totalViews: 1840,
      totalLikes: 125,
      totalComments: 17,
      platforms: [
        {
          platform: 'YOUTUBE',
          postId: 'p1',
          postStatus: 'PUBLISHED',
          postUrl: 'https://youtube.com/shorts/1',
          publishedAt: '2026-12-01T07:00:00Z',
          errorMessage: null,
          views: 640,
          likes: 40,
          comments: 5,
          shares: 0,
          saves: 0,
          subscribersGained: 3,
          lastCollectedAt: '2026-12-01T08:00:00Z',
          history: [],
        },
        {
          platform: 'INSTAGRAM',
          postId: 'p2',
          postStatus: 'PUBLISHED',
          postUrl: 'https://instagram.com/reel/1',
          publishedAt: '2026-12-01T07:00:00Z',
          errorMessage: null,
          views: 1200,
          likes: 85,
          comments: 12,
          shares: 4,
          saves: 9,
          subscribersGained: null,
          lastCollectedAt: '2026-12-01T08:00:00Z',
          history: [],
        },
        {
          platform: 'FACEBOOK',
          postId: null,
          postStatus: 'NOT_POSTED',
          postUrl: null,
          publishedAt: null,
          errorMessage: null,
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          saves: 0,
          subscribersGained: null,
          lastCollectedAt: null,
          history: [],
        },
      ],
    });
  });

  it('shows uploaded videos list and opens 3-platform analytics tab on click', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Floral Kurti')).toBeInTheDocument();
      expect(screen.getByText('Queued Casual Dress')).toBeInTheDocument();
    });

    expect(screen.getAllByText('View Analytics')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Queued Casual Dress/i })).not.toBeInTheDocument();

    expect(screen.getByText('Performance Summary (Last 7 Days)')).toBeInTheDocument();
    expect(screen.getByText('2,500')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('1,840 views · 125 likes · 17 comments')).toBeInTheDocument();
      expect(screen.getByText('YT: 640 · IG: 1,200')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Floral Kurti'));

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'All Platforms' })).toBeInTheDocument();
    });

    expect(videosApi.getVideoAnalytics).toHaveBeenCalledWith('vid-1', false);
    expect(videosApi.getVideoAnalytics).toHaveBeenCalledWith('vid-1', true);

    expect(screen.getByRole('tab', { name: 'YouTube' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Instagram' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Facebook' })).toBeInTheDocument();
    expect(screen.getByText('1,200')).toBeInTheDocument();
    expect(screen.getByText('640')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'YouTube' }));
    expect(screen.getByText('Subs Gained')).toBeInTheDocument();
  });
});
