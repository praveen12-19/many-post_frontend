export type VideoStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'DRAFT'
  | 'APPROVED'
  | 'POSTING'
  | 'POSTED'
  | 'PARTIAL'
  | 'SKIPPED'
  | 'REJECTED'
  | 'FAILED';

export type Platform = 'INSTAGRAM' | 'YOUTUBE' | 'FACEBOOK';

export type CaptionLanguage = 'en' | 'ta' | 'en-ta';

export interface Settings {
  postsPerDay: number;
  postTimes: string[];
  todayOverride: number | null;
  todayOverrideDate: string | null;
  paused: boolean;
  brandHandle: string | null;
  captionLanguage: CaptionLanguage;
  categories: string[];
  genders: string[];
  imageSecond: number;
  autoPublish: boolean;
  platformsEnabled: Platform[];
  reportTime: string;
  lowQueueThreshold: number;
}

export interface UpdateSettingsPayload {
  postsPerDay: number;
  postTimes: string[];
  paused: boolean;
  brandHandle?: string | null;
  captionLanguage: CaptionLanguage;
  categories: string[];
  genders: string[];
  imageSecond: number;
  autoPublish: boolean;
  platformsEnabled: Platform[];
  reportTime: string;
  lowQueueThreshold: number;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  username: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  details?: Record<string, string>;
}

export interface UploadSignatureRequest {
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
}

export interface UploadSignatureResponse {
  provider: string;
  cloudName: string | null;
  apiKey: string | null;
  timestamp: number | null;
  signature: string | null;
  folder: string;
  publicId: string;
  uploadUrl: string;
}

export interface RegisterVideoRequest {
  storageKey: string;
  publicUrl?: string;
  affiliateLink: string;
  note?: string;
  fileSizeBytes?: number;
}

export interface CandidateImage {
  second: number;
  storageKey: string;
  imageUrl: string;
}

export interface Video {
  id: string;
  storageKey: string;
  publicUrl: string | null;
  affiliateLink: string;
  note: string | null;
  productName: string | null;
  category: string | null;
  gender: string | null;
  description: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  imageSecond: number | null;
  durationSec: number | null;
  status: VideoStatus;
  queuePosition: number | null;
  needsReview?: boolean;
  errorMessage?: string | null;
  candidateImages?: CandidateImage[] | null;
  createdAt: string;
  approvedAt: string | null;
  postedAt: string | null;
}

export interface UpdateDraftRequest {
  productName?: string | null;
  category?: string | null;
  gender?: string | null;
  description?: string | null;
  affiliateLink?: string;
  note?: string | null;
  imageSecond?: number | null;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface StatPoint {
  collectedAt: string;
  views: number;
  likes: number;
  comments: number;
}

export interface PlatformAnalytics {
  platform: Platform;
  postId: string | null;
  postStatus: 'PENDING' | 'PUBLISHED' | 'FAILED' | 'NOT_POSTED';
  postUrl: string | null;
  publishedAt: string | null;
  errorMessage: string | null;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  subscribersGained: number | null;
  lastCollectedAt: string | null;
  history: StatPoint[];
}

export interface VideoAnalyticsResponse {
  videoId: string;
  productName: string | null;
  storageKey: string;
  publicUrl: string | null;
  videoStatus: VideoStatus;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  platforms: PlatformAnalytics[];
}
