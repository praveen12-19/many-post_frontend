import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DraftsPage } from './DraftsPage';
import * as videosApi from '../api/videos';
import * as settingsApi from '../api/settings';

vi.mock('../api/videos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/videos')>();
  return {
    ...actual,
    listVideos: vi.fn(),
    updateDraft: vi.fn(),
    approveDraft: vi.fn(),
    rejectDraft: vi.fn(),
    regenerateDraft: vi.fn(),
    regenerateCaptions: vi.fn(),
  };
});

vi.mock('../api/settings', () => ({
  getSettings: vi.fn(),
}));

describe('DraftsPage', () => {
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
      categories: ['Kurtis', 'Sarees'],
      genders: ['Women', 'Men'],
      imageSecond: 2.0,
      autoPublish: false,
      platformsEnabled: ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'],
      reportTime: '21:30',
      lowQueueThreshold: 2,
    });

    vi.mocked(videosApi.listVideos).mockResolvedValue({
      items: [
        {
          id: 'd1',
          storageKey: 'videos/d1',
          publicUrl: 'https://res.cloudinary.com/demo/video/upload/videos/d1.mp4',
          affiliateLink: 'https://meesho.com/1',
          note: 'Blue kurti',
          productName: 'Floral Cotton Kurti',
          category: '',
          gender: 'Women',
          description: 'Printed floral kurti.',
          imageKey: 'tmp/d1_frame_2',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/tmp/d1_frame_2.jpg',
          imageSecond: 2.0,
          durationSec: 18,
          status: 'DRAFT',
          queuePosition: null,
          needsReview: true,
          candidateImages: [
            { second: 1.0, storageKey: 'tmp/d1_frame_1', imageUrl: 'https://res.cloudinary.com/demo/image/upload/tmp/d1_frame_1.jpg' },
            { second: 2.0, storageKey: 'tmp/d1_frame_2', imageUrl: 'https://res.cloudinary.com/demo/image/upload/tmp/d1_frame_2.jpg' },
            { second: 3.0, storageKey: 'tmp/d1_frame_3', imageUrl: 'https://res.cloudinary.com/demo/image/upload/tmp/d1_frame_3.jpg' },
          ],
          igCaption: 'Pretty floral kurti for daily wear @meeshoapp @meeshocreatorclub',
          fbCaption: 'Shop this floral kurti now!',
          ytTitle: 'Floral Cotton Kurti #Shorts',
          ytDescription: 'Comfortable printed floral kurti.',
          ytTags: ['kurti', 'shorts'],
          createdAt: '2026-12-01T08:00:00Z',
          approvedAt: null,
          postedAt: null,
        },
      ],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
    });

    vi.mocked(videosApi.updateDraft).mockResolvedValue({} as any);
    vi.mocked(videosApi.approveDraft).mockResolvedValue({} as any);
    vi.mocked(videosApi.regenerateDraft).mockResolvedValue({} as any);
    vi.mocked(videosApi.regenerateCaptions).mockResolvedValue({} as any);
    vi.mocked(videosApi.rejectDraft).mockResolvedValue({} as any);
  });

  it('renders draft fields, AI captions, needs-review badge, candidate frames, and approves draft', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <DraftsPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Floral Cotton Kurti')).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue(/Pretty floral kurti for daily wear/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'YouTube' }));
    expect(screen.getByDisplayValue('Floral Cotton Kurti #Shorts')).toBeInTheDocument();

    expect(screen.getByText('Needs review')).toBeInTheDocument();
    expect(screen.getByAltText('Frame at 1s')).toBeInTheDocument();
    expect(screen.getByAltText('Frame at 3s')).toBeInTheDocument();

    fireEvent.click(screen.getByAltText('Frame at 3s'));
    fireEvent.click(screen.getByRole('button', { name: /approve/i }));

    await waitFor(() => {
      expect(videosApi.approveDraft).toHaveBeenCalledWith('d1', 3);
    });

    fireEvent.click(screen.getByRole('button', { name: /generate captions/i }));
    await waitFor(() => {
      expect(videosApi.regenerateCaptions).toHaveBeenCalledWith('d1');
    });

    fireEvent.click(screen.getByRole('button', { name: /regenerate with ai/i }));
    await waitFor(() => {
      expect(videosApi.regenerateDraft).toHaveBeenCalledWith('d1');
    });
  });
});
