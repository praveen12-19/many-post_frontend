import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadPage } from './UploadPage';
import * as videosApi from '../api/videos';

vi.mock('../api/videos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/videos')>();
  return {
    ...actual,
    getUploadSignature: vi.fn(),
    uploadVideoDirectly: vi.fn(),
    registerVideo: vi.fn(),
    listVideos: vi.fn(),
    deleteVideo: vi.fn(),
  };
});

const renderWithClient = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <UploadPage />
    </QueryClientProvider>
  );
};

describe('UploadPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(videosApi.listVideos).mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
  });

  it('rejects video files larger than 100 MB', () => {
    renderWithClient();

    const fileInput = screen.getByTestId('video-file-input');
    const oversizedFile = new File(['x'], 'large-video.mp4', { type: 'video/mp4' });
    Object.defineProperty(oversizedFile, 'size', { value: 101 * 1024 * 1024 });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(screen.getByText(/exceeds the 100 MB free plan limit/i)).toBeInTheDocument();
  });

  it('renders existing uploaded videos and registers newly uploaded video', async () => {
    vi.mocked(videosApi.listVideos).mockResolvedValueOnce({
      items: [
        {
          id: 'existing-1',
          storageKey: 'videos/existing-1',
          publicUrl: 'https://res.cloudinary.com/demo-cloud/video/upload/v1/videos/existing-1.mp4',
          affiliateLink: 'https://www.meesho.com/existing',
          note: 'Saved clip',
          productName: null,
          category: null,
          gender: null,
          description: null,
          imageKey: null,
          imageUrl: null,
          imageSecond: null,
          durationSec: null,
          status: 'UPLOADED',
          queuePosition: null,
          createdAt: '2026-12-01T07:00:00Z',
          approvedAt: null,
          postedAt: null,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    vi.mocked(videosApi.getUploadSignature).mockResolvedValue({
      provider: 'cloudinary',
      cloudName: 'demo-cloud',
      apiKey: 'demo-key',
      timestamp: 1732968000,
      signature: 'sig-123',
      folder: 'videos',
      publicId: 'uuid-1',
      uploadUrl: 'https://api.cloudinary.com/v1_1/demo-cloud/video/upload',
    });

    vi.mocked(videosApi.uploadVideoDirectly).mockImplementation(async (_sig, _file, onProgress) => {
      onProgress(100);
      return {
        storageKey: 'videos/uuid-1',
        publicUrl: 'https://res.cloudinary.com/demo-cloud/video/upload/v1/videos/uuid-1.mp4',
      };
    });

    vi.mocked(videosApi.registerVideo).mockResolvedValue({
      id: 'vid-1',
      storageKey: 'videos/uuid-1',
      publicUrl: 'https://res.cloudinary.com/demo-cloud/video/upload/v1/videos/uuid-1.mp4',
      affiliateLink: 'https://www.meesho.com/kurti',
      note: 'Cotton kurti',
      productName: null,
      category: null,
      gender: null,
      description: null,
      imageKey: null,
      imageUrl: null,
      imageSecond: null,
      durationSec: null,
      status: 'UPLOADED',
      queuePosition: null,
      createdAt: '2026-11-30T12:00:00Z',
      approvedAt: null,
      postedAt: null,
    });

    renderWithClient();

    await waitFor(() => {
      expect(screen.getByText('videos/existing-1')).toBeInTheDocument();
    });

    const fileInput = screen.getByTestId('video-file-input');
    const validFile = new File(['video-bytes'], 'kurti.mp4', { type: 'video/mp4' });

    fireEvent.change(fileInput, { target: { files: [validFile] } });

    const linkInput = screen.getByPlaceholderText('https://www.meesho.com/...');
    fireEvent.change(linkInput, { target: { value: 'https://www.meesho.com/kurti' } });

    const noteInput = screen.getByPlaceholderText(/Festive cotton kurti/i);
    fireEvent.change(noteInput, { target: { value: 'Cotton kurti' } });

    fireEvent.click(screen.getByRole('button', { name: /upload & register videos/i }));

    await waitFor(() => {
      expect(screen.getByText('Uploaded')).toBeInTheDocument();
    });

    expect(videosApi.getUploadSignature).toHaveBeenCalledTimes(1);
    expect(videosApi.uploadVideoDirectly).toHaveBeenCalledTimes(1);
    expect(videosApi.registerVideo).toHaveBeenCalledWith({
      storageKey: 'videos/uuid-1',
      publicUrl: 'https://res.cloudinary.com/demo-cloud/video/upload/v1/videos/uuid-1.mp4',
      affiliateLink: 'https://www.meesho.com/kurti',
      note: 'Cotton kurti',
      fileSizeBytes: validFile.size,
    });
  });

  it('asks for confirmation before deleting and removes video immediately when confirmed', async () => {
    vi.mocked(videosApi.listVideos)
      .mockResolvedValueOnce({
        items: [
          {
            id: 'del-1',
            storageKey: 'videos/del-1',
            publicUrl: 'https://res.cloudinary.com/demo-cloud/video/upload/v1/videos/del-1.mp4',
            affiliateLink: 'https://www.meesho.com/item',
            note: null,
            productName: 'Pink Kurti Set',
            category: null,
            gender: null,
            description: null,
            imageKey: null,
            imageUrl: null,
            imageSecond: null,
            durationSec: null,
            status: 'DRAFT',
            queuePosition: null,
            createdAt: '2026-12-01T07:00:00Z',
            approvedAt: null,
            postedAt: null,
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
      })
      .mockResolvedValue({
        items: [],
        page: 0,
        size: 20,
        totalElements: 0,
        totalPages: 0,
      });

    let resolveDelete!: () => void;
    vi.mocked(videosApi.deleteVideo).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        })
    );

    renderWithClient();

    await waitFor(() => {
      expect(screen.getByText('Pink Kurti Set')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /delete videos\/del-1/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(videosApi.deleteVideo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /delete videos\/del-1/i }));
    const confirmBtn = screen.getByRole('dialog').querySelector('button:last-of-type') as HTMLButtonElement;
    fireEvent.click(confirmBtn);

    // Removed optimistically from UI before backend HTTP DELETE resolves
    await waitFor(() => {
      expect(screen.queryByText('Pink Kurti Set')).not.toBeInTheDocument();
      expect(videosApi.deleteVideo).toHaveBeenCalledWith('del-1');
    });
    resolveDelete();
  });
});
