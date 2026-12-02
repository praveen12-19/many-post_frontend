import axios from 'axios';
import { apiClient } from './client';
import {
  PageResponse,
  RegisterVideoRequest,
  UpdateDraftRequest,
  UploadSignatureRequest,
  UploadSignatureResponse,
  Video,
  VideoAnalyticsResponse,
  VideoStatus,
} from '../types';

export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB free plan limit
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;  // 10 MB free plan limit

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime'];
const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.mov'];

export function validateVideoFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_VIDEO_TYPES.includes(file.type.toLowerCase());

  if (!hasValidExtension && !ALLOWED_VIDEO_TYPES.includes(file.type.toLowerCase())) {
    return `${file.name}: Only .mp4 and .mov videos are supported.`;
  }
  if (!hasValidMime) {
    return `${file.name}: Unsupported file type (${file.type}). Use MP4 or MOV.`;
  }
  if (file.size <= 0) {
    return `${file.name}: File cannot be empty.`;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return `${file.name}: Video exceeds the 100 MB free plan limit.`;
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  if (file.size <= 0) {
    return `${file.name}: Image cannot be empty.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name}: Image exceeds the 10 MB free plan limit.`;
  }
  return null;
}

export const getUploadSignature = async (
  payload: UploadSignatureRequest
): Promise<UploadSignatureResponse> => {
  const res = await apiClient.post<UploadSignatureResponse>('/api/videos/upload-signature', payload);
  return res.data;
};

export interface DirectUploadResult {
  storageKey: string;
  publicUrl?: string;
}

export const uploadVideoDirectly = async (
  signature: UploadSignatureResponse,
  file: File,
  onProgress: (percent: number) => void
): Promise<DirectUploadResult> => {
  if (signature.cloudName && signature.signature && signature.apiKey && signature.timestamp != null) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signature.apiKey);
    formData.append('timestamp', String(signature.timestamp));
    formData.append('signature', signature.signature);
    formData.append('folder', signature.folder);
    formData.append('public_id', signature.publicId);

    const res = await axios.post<{ public_id: string; secure_url: string }>(
      signature.uploadUrl,
      formData,
      {
        onUploadProgress: (event) => {
          if (event.total && event.total > 0) {
            onProgress(Math.round((event.loaded * 100) / event.total));
          }
        },
      }
    );

    return {
      storageKey: res.data.public_id,
      publicUrl: res.data.secure_url,
    };
  }

  await axios.put(signature.uploadUrl, file, {
    headers: {
      'Content-Type': file.type || 'video/mp4',
    },
    onUploadProgress: (event) => {
      if (event.total && event.total > 0) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });

  return {
    storageKey: signature.folder && !signature.publicId.startsWith(`${signature.folder}/`)
      ? `${signature.folder}/${signature.publicId}`
      : signature.publicId,
  };
};

export const registerVideo = async (payload: RegisterVideoRequest): Promise<Video> => {
  const res = await apiClient.post<Video>('/api/videos', payload);
  return res.data;
};

export const listVideos = async (
  status?: VideoStatus,
  page = 0,
  size = 20
): Promise<PageResponse<Video>> => {
  const res = await apiClient.get<PageResponse<Video>>('/api/videos', {
    params: { ...(status ? { status } : {}), page, size },
  });
  return res.data;
};

export const deleteVideo = async (id: string): Promise<void> => {
  await apiClient.delete(`/api/videos/${id}`);
};

export const skipVideo = async (id: string): Promise<Video> => {
  const res = await apiClient.post<Video>(`/api/videos/${id}/skip`);
  return res.data;
};

export const reorderQueue = async (orderedIds: string[]): Promise<Video[]> => {
  const res = await apiClient.put<Video[]>('/api/queue/order', { orderedIds });
  return res.data;
};

export const updateDraft = async (id: string, payload: UpdateDraftRequest): Promise<Video> => {
  const res = await apiClient.put<Video>(`/api/videos/${id}`, payload);
  return res.data;
};

export const approveDraft = async (id: string, imageSecond?: number | null): Promise<Video> => {
  const res = await apiClient.post<Video>(`/api/videos/${id}/approve`, imageSecond != null ? { imageSecond } : {});
  return res.data;
};

export const rejectDraft = async (id: string): Promise<Video> => {
  const res = await apiClient.post<Video>(`/api/videos/${id}/reject`);
  return res.data;
};

export const regenerateDraft = async (id: string): Promise<Video> => {
  const res = await apiClient.post<Video>(`/api/videos/${id}/regenerate`);
  return res.data;
};

export const regenerateCaptions = async (id: string): Promise<Video> => {
  const res = await apiClient.post<Video>(`/api/videos/${id}/regenerate-captions`);
  return res.data;
};

export const getVideoAnalytics = async (
  id: string,
  refresh = false
): Promise<VideoAnalyticsResponse> => {
  const res = await apiClient.get<VideoAnalyticsResponse>(`/api/videos/${id}/analytics`, {
    params: { refresh },
  });
  return res.data;
};
