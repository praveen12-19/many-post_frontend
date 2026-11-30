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
