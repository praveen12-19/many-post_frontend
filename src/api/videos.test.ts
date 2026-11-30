import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { uploadVideoDirectly } from './videos';

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  return {
    ...actual,
    default: {
      ...actual.default,
      create: actual.default.create,
      post: vi.fn(),
      put: vi.fn(),
    },
  };
});

describe('uploadVideoDirectly', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('posts multipart FormData with required Cloudinary fields and returns public_id + secure_url', async () => {
    vi.mocked(axios.post).mockResolvedValue({
      data: {
        public_id: 'videos/uuid-123',
        secure_url: 'https://res.cloudinary.com/my-cloud/video/upload/v1/videos/uuid-123.mp4',
      },
    });

    const file = new File(['abc'], 'reel.mp4', { type: 'video/mp4' });
    const result = await uploadVideoDirectly(
      {
        provider: 'cloudinary',
        cloudName: 'my-cloud',
        apiKey: 'my-api-key',
        timestamp: 1732968000,
        signature: 'my-sig',
        folder: 'videos',
        publicId: 'uuid-123',
        uploadUrl: 'https://api.cloudinary.com/v1_1/my-cloud/video/upload',
      },
      file,
      vi.fn()
    );

    expect(axios.post).toHaveBeenCalledTimes(1);
    const [url, formData] = vi.mocked(axios.post).mock.calls[0];
    expect(url).toBe('https://api.cloudinary.com/v1_1/my-cloud/video/upload');
    expect(formData).toBeInstanceOf(FormData);
    const fd = formData as FormData;
    expect(fd.get('api_key')).toBe('my-api-key');
    expect(fd.get('timestamp')).toBe('1732968000');
    expect(fd.get('signature')).toBe('my-sig');
    expect(fd.get('folder')).toBe('videos');
    expect(fd.get('public_id')).toBe('uuid-123');
    expect(fd.get('file')).toBe(file);

    expect(result).toEqual({
      storageKey: 'videos/uuid-123',
      publicUrl: 'https://res.cloudinary.com/my-cloud/video/upload/v1/videos/uuid-123.mp4',
    });
  });
});
