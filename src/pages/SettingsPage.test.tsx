import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SettingsPage } from './SettingsPage';
import * as settingsApi from '../api/settings';
import * as postingApi from '../api/posting';

vi.mock('../api/settings', () => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  pausePosting: vi.fn(),
  resumePosting: vi.fn(),
}));

vi.mock('../api/posting', () => ({
  getPlatformStatuses: vi.fn(),
  startYouTubeConnect: vi.fn(),
  disconnectYouTube: vi.fn(),
  runPostNow: vi.fn(),
  getPosts: vi.fn(),
  retryPost: vi.fn(),
}));

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loaded settings values and platform connections', async () => {
    vi.mocked(postingApi.getPlatformStatuses).mockResolvedValue([
      { platform: 'YOUTUBE', connected: false, accountLabel: null, expiresAt: null, detail: 'Ready to connect' },
      { platform: 'INSTAGRAM', connected: true, accountLabel: 'IG ID 123', expiresAt: null, detail: 'Meta Graph configured' },
      { platform: 'FACEBOOK', connected: true, accountLabel: 'Page 456', expiresAt: null, detail: 'Meta Graph configured' },
    ]);
    vi.mocked(settingsApi.getSettings).mockResolvedValue({
      postsPerDay: 2,
      postTimes: ['12:00', '19:00'],
      todayOverride: null,
      todayOverrideDate: null,
      paused: false,
      brandHandle: '@meesho',
      captionLanguage: 'en',
      categories: ['Kurtis', 'Sarees'],
      genders: ['Women', 'Men'],
      imageSecond: 2.0,
      autoPublish: false,
      platformsEnabled: ['INSTAGRAM', 'YOUTUBE'],
      reportTime: '21:30',
      lowQueueThreshold: 2,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <SettingsPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('@meesho')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /connect youtube/i })).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue('Kurtis, Sarees')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pause posting/i })).toBeInTheDocument();
    expect(screen.getByText('Platform Connections')).toBeInTheDocument();
  });

  it('allows manual mobile typing of Posts / Day and custom manual Post Times', async () => {
    vi.mocked(postingApi.getPlatformStatuses).mockResolvedValue([
      { platform: 'YOUTUBE', connected: true, accountLabel: 'YT', expiresAt: null, detail: 'Connected' },
      { platform: 'INSTAGRAM', connected: true, accountLabel: 'IG', expiresAt: null, detail: 'Connected' },
      { platform: 'FACEBOOK', connected: true, accountLabel: 'FB', expiresAt: null, detail: 'Connected' },
    ]);
    vi.mocked(settingsApi.getSettings).mockResolvedValue({
      postsPerDay: 1,
      postTimes: ['18:00'],
      todayOverride: null,
      todayOverrideDate: null,
      paused: false,
      brandHandle: '@meesho',
      captionLanguage: 'en',
      categories: ['Kurtis'],
      genders: ['Women'],
      imageSecond: 2.0,
      autoPublish: true,
      platformsEnabled: ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'],
      reportTime: '22:00',
      lowQueueThreshold: 2,
    });
    vi.mocked(settingsApi.updateSettings).mockResolvedValue({
      postsPerDay: 4,
      postTimes: ['09:00', '12:00', '15:00', '18:00'],
      todayOverride: null,
      todayOverrideDate: null,
      paused: false,
      brandHandle: '@meesho',
      captionLanguage: 'en',
      categories: ['Kurtis'],
      genders: ['Women'],
      imageSecond: 2.0,
      autoPublish: true,
      platformsEnabled: ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'],
      reportTime: '22:00',
      lowQueueThreshold: 2,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <SettingsPage />
      </QueryClientProvider>
    );

    const postsInput = await screen.findByLabelText('Posts / Day (1–6)');
    fireEvent.change(postsInput, { target: { value: '' } });
    expect((postsInput as HTMLInputElement).value).toBe('');

    fireEvent.change(postsInput, { target: { value: '4' } });
    expect((postsInput as HTMLInputElement).value).toBe('4');

    const slot1 = screen.getByLabelText('Post time 1');
    const slot2 = screen.getByLabelText('Post time 2');
    const slot3 = screen.getByLabelText('Post time 3');
    const slot4 = screen.getByLabelText('Post time 4');

    fireEvent.change(slot1, { target: { value: '9:00' } });
    fireEvent.change(slot2, { target: { value: '12' } });
    fireEvent.change(slot3, { target: { value: '15:00' } });
    fireEvent.change(slot4, { target: { value: '18:00' } });

    fireEvent.click(screen.getByRole('button', { name: /save settings/i }));

    await waitFor(() => {
      expect(settingsApi.updateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          postsPerDay: 4,
          postTimes: ['09:00', '12:00', '15:00', '18:00'],
        })
      );
    });
  });
});
