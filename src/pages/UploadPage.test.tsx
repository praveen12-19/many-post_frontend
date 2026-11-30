import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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
  };
});

describe('UploadPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects video files larger than 100 MB', () => {
    render(<UploadPage />);

    const fileInput = screen.getByTestId('video-file-input');
    const oversizedFile = new File(['x'], 'large-video.mp4', { type: 'video/mp4' });
    Object.defineProperty(oversizedFile, 'size', { value: 101 * 1024 * 1024 });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(screen.getByText(/exceeds the 100 MB free plan limit/i)).toBeInTheDocument();
  });

  it('signs, uploads directly to Cloudinary, and registers video', async () => {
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

    render(<UploadPage />);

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
});
