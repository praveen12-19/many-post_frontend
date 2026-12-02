import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueuePage } from './QueuePage';
import * as videosApi from '../api/videos';
import * as settingsApi from '../api/settings';

vi.mock('../api/videos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/videos')>();
  return {
    ...actual,
    listVideos: vi.fn(),
    skipVideo: vi.fn(),
    deleteVideo: vi.fn(),
    reorderQueue: vi.fn(),
  };
});

vi.mock('../api/settings', () => ({
  getSettings: vi.fn(),
}));

describe('QueuePage', () => {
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

    vi.mocked(videosApi.listVideos).mockResolvedValue({
      items: [
        {
          id: 'q1',
          storageKey: 'videos/q1',
          publicUrl: 'https://res.cloudinary.com/demo/video/upload/videos/q1.mp4',
          affiliateLink: 'https://meesho.com/1',
          note: null,
          productName: 'Anarkali Kurti',
          category: 'Kurtis',
          gender: 'Women',
          description: null,
          imageKey: 'products/q1.jpg',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/products/q1.jpg',
          imageSecond: 2.0,
          durationSec: 20,
          status: 'APPROVED',
          queuePosition: 1,
          igCaption: 'Anarkali kurti IG caption @meeshoapp',
          fbCaption: 'Anarkali kurti FB caption',
          ytTitle: 'Anarkali Kurti #Shorts',
          ytDescription: 'Anarkali kurti YT description',
          createdAt: '2026-12-01T06:00:00Z',
          approvedAt: '2026-12-01T07:00:00Z',
          postedAt: null,
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    vi.mocked(videosApi.skipVideo).mockResolvedValue({} as any);
    vi.mocked(videosApi.deleteVideo).mockResolvedValue();
  });

  it('renders queued videos with schedule estimate and triggers skip/delete', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <QueuePage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Anarkali Kurti')).toBeInTheDocument();
    });
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText(/19:00 IST/)).toBeInTheDocument();
    expect(screen.queryByText('Anarkali kurti IG caption @meeshoapp')).not.toBeInTheDocument();

    // Click post name to elaborate 3-platform captions, then click again to shrink
    fireEvent.click(screen.getByRole('button', { name: /^anarkali kurti$/i }));
    expect(screen.getByText('Anarkali kurti IG caption @meeshoapp')).toBeInTheDocument();
    expect(screen.getByText('Anarkali kurti FB caption')).toBeInTheDocument();
    expect(screen.getByText('Anarkali Kurti #Shorts')).toBeInTheDocument();
    expect(screen.getByText('Anarkali kurti YT description')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^anarkali kurti$/i }));
    expect(screen.queryByText('Anarkali kurti IG caption @meeshoapp')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /skip/i }));
    await waitFor(() => {
      expect(videosApi.skipVideo).toHaveBeenCalledWith('q1');
    });

    fireEvent.click(screen.getByRole('button', { name: /delete anarkali kurti/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(videosApi.deleteVideo).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole('dialog').querySelector('button:last-of-type') as HTMLButtonElement;
    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(videosApi.deleteVideo).toHaveBeenCalledWith('q1');
    });
  });
});
