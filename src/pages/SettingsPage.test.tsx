import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';
import * as settingsApi from '../api/settings';

vi.mock('../api/settings', () => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  pausePosting: vi.fn(),
  resumePosting: vi.fn(),
}));

describe('SettingsPage', () => {
  it('renders loaded settings values', async () => {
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
      expect(screen.getByText('Settings')).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue('@meesho')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Kurtis, Sarees')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pause posting/i })).toBeInTheDocument();
  });
});
