import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Play, Pause, Upload, SlidersHorizontal, ArrowRight, BarChart3, Film, Send, RefreshCw, TrendingUp } from 'lucide-react';
import { Card, StatusAlert } from '../components/ui';
import { VideoAnalyticsPanel } from '../components/VideoAnalyticsPanel';
import { useSettings, useTogglePause } from '../hooks/useSettings';
import { useVideoAnalytics, useVideos } from '../hooks/useVideos';
import { useRunPostNow } from '../hooks/usePosting';
import { useCollectStats, useStatsSummary, useVideosStatsOverview } from '../hooks/useStats';
import { Platform, VideoStatsOverview } from '../types';

const SHORT_PLATFORM_LABEL: Record<Platform, string> = {
  YOUTUBE: 'YT',
  INSTAGRAM: 'IG',
  FACEBOOK: 'FB',
};

function formatRequestError(error: unknown, fallback: string): string {
  const err = error as { response?: { status?: number; data?: { message?: string } }; message?: string } | null;
  if (!err) return fallback;
  const serverMsg = err.response?.data?.message;
  if (serverMsg) return `${fallback} (${serverMsg})`;
  if (err.response?.status) return `${fallback} (HTTP ${err.response.status})`;
  if (err.message === 'Network Error') {
    return `${fallback} (Backend unreachable or waking up — wait a few seconds and retry.)`;
  }
  return fallback;
}

export const DashboardPage: React.FC = () => {
  const { data: settings, isLoading: loadingSettings } = useSettings();
  const togglePause = useTogglePause();
  const runPostNow = useRunPostNow();
  const [statsDays, setStatsDays] = useState<7 | 30>(7);
  const { data: summary } = useStatsSummary(statsDays);
  const { data: videosOverview = [] } = useVideosStatsOverview();
  const collectStats = useCollectStats();
  const {
    data: videosPage,
    isLoading: loadingVideos,
    error: videosError,
    refetch: refetchVideos,
  } = useVideos();

  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [postNowNotice, setPostNowNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const {
    data: analytics,
    isLoading: loadingAnalytics,
    error: analyticsError,
    refetch: refetchAnalytics,
    isRefreshingLive,
  } = useVideoAnalytics(selectedVideoId);

  if (loadingSettings) {
    return <div className="text-sm text-slate-500">Loading...</div>;
  }

  const videos = videosPage?.items || [];
  const overviewByVideoId = new Map<string, VideoStatsOverview>(
    videosOverview.map((item) => [item.videoId, item])
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <h1 className="text-lg sm:text-xl font-semibold text-slate-900">Dashboard</h1>

        {settings && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium border ${
                settings.paused
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {settings.paused ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {settings.paused ? 'Paused' : 'Active'}
            </span>
            <button
              onClick={() => togglePause.mutate(!settings.paused)}
              disabled={togglePause.isPending}
              className="px-2.5 sm:px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
            >
              {settings.paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() =>
                runPostNow.mutate(undefined, {
                  onSuccess: (res) =>
                    setPostNowNotice({
                      type: res.videoStatus === 'FAILED' ? 'error' : 'success',
                      text: res.message,
                    }),
                  onError: (err) =>
                    setPostNowNotice({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Post Now failed',
                    }),
                })
              }
              disabled={runPostNow.isPending}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white transition disabled:opacity-50"
            >
              <Send className="w-3 h-3" />
              {runPostNow.isPending ? 'Posting...' : 'Post Now'}
            </button>
          </div>
        )}
      </div>

      {postNowNotice && <StatusAlert type={postNowNotice.type} message={postNowNotice.text} />}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
        <Card title="Posts Today" action={<Clock className="w-4 h-4 text-indigo-500" />}>
          <p className="text-2xl sm:text-3xl font-semibold text-slate-900">
            {settings?.todayOverride ?? settings?.postsPerDay ?? 1}
          </p>
          <div className="flex flex-wrap gap-1 sm:gap-1.5 mt-2 sm:mt-3">
            {(settings?.postTimes || ['19:00']).map((time) => (
              <span
                key={time}
                className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-medium"
              >
                {time} IST
              </span>
            ))}
          </div>
        </Card>

        <Card
          title="Platforms"
          action={
            <span className="text-[11px] sm:text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              {settings?.platformsEnabled?.length || 0}/3
            </span>
          }
        >
          <div className="flex flex-wrap gap-1 sm:gap-1.5">
            {settings?.platformsEnabled?.length ? (
              settings.platformsEnabled.map((platform) => (
                <span
                  key={platform}
                  className="px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-indigo-50 text-indigo-700 text-[10px] sm:text-xs font-medium"
                >
                  {platform}
                </span>
              ))
            ) : (
              <span className="text-sm text-slate-400">None</span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-2 sm:mt-3 truncate">
            Brand: <span className="text-slate-800 font-medium">{settings?.brandHandle || '—'}</span>
          </p>
        </Card>

        <Card title="Quick Actions" className="col-span-2 md:col-span-1">
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
            <Link
              to="/upload"
              className="flex items-center justify-between px-2.5 sm:px-3 py-2 rounded-lg bg-slate-50 hover:bg-indigo-50 text-xs sm:text-sm font-medium text-slate-700 hover:text-indigo-700 transition"
            >
              <span className="inline-flex items-center gap-1.5 sm:gap-2 truncate">
                <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Upload Videos
              </span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>
            <Link
              to="/settings"
              className="flex items-center justify-between px-2.5 sm:px-3 py-2 rounded-lg bg-slate-50 hover:bg-indigo-50 text-xs sm:text-sm font-medium text-slate-700 hover:text-indigo-700 transition"
            >
              <span className="inline-flex items-center gap-1.5 sm:gap-2 truncate">
                <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Settings
              </span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Multi-Platform Stats Summary */}
      {summary && (
        <Card
          title={`Performance Summary (Last ${summary.days} Days)`}
          action={
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                {([7, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setStatsDays(d)}
                    className={`px-2.5 py-1 font-medium ${
                      statsDays === d ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => collectStats.mutate()}
                disabled={collectStats.isPending}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${collectStats.isPending ? 'animate-spin' : ''}`} />
                {collectStats.isPending ? 'Refreshing...' : 'Refresh Stats'}
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4">
            <div className="p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-100">
              <p className="text-[11px] sm:text-xs text-slate-500">Total Views</p>
              <p className="text-lg sm:text-xl font-semibold text-slate-900">{summary.totalViews.toLocaleString()}</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-100">
              <p className="text-[11px] sm:text-xs text-slate-500">Total Likes</p>
              <p className="text-lg sm:text-xl font-semibold text-slate-900">{summary.totalLikes.toLocaleString()}</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-100">
              <p className="text-[11px] sm:text-xs text-slate-500">Total Comments</p>
              <p className="text-lg sm:text-xl font-semibold text-slate-900">{summary.totalComments.toLocaleString()}</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-100">
              <p className="text-[11px] sm:text-xs text-slate-500">Published Posts</p>
              <p className="text-lg sm:text-xl font-semibold text-slate-900">{summary.totalPublishedPosts}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
            {summary.platforms.map((p) => (
              <div key={p.platform} className="p-2.5 sm:p-3 rounded-lg border border-slate-200/80 bg-white">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-indigo-700">{p.platform}</span>
                  {p.followers !== null && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <TrendingUp className="w-3 h-3 text-emerald-600" />
                      {p.followers.toLocaleString()} followers
                      {p.followerDelta !== null && p.followerDelta !== 0 && (
                        <span className={p.followerDelta > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                          ({p.followerDelta > 0 ? '+' : ''}{p.followerDelta})
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {p.views.toLocaleString()} views · {p.likes.toLocaleString()} likes · {p.comments.toLocaleString()} comments
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Uploaded Videos & Individual Analytics */}
      <Card
        title={`Uploaded Videos (${videos.length})`}
        action={<BarChart3 className="w-4 h-4 text-indigo-500" />}
      >
        {loadingVideos && <p className="text-sm text-slate-500">Loading videos...</p>}
        {videosError && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-800">
            <span>{formatRequestError(videosError, 'Failed to load uploaded videos.')}</span>
            <button
              type="button"
              onClick={() => void refetchVideos()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        )}
        {!loadingVideos && !videosError && videos.length === 0 && (
          <p className="text-sm text-slate-500 py-3">No videos uploaded yet.</p>
        )}

        {videos.length > 0 && (
          <div className="divide-y divide-slate-100">
            {videos.map((video) => {
              const isPosted = video.status === 'POSTED';
              const isSelected = isPosted && selectedVideoId === video.id;
              const vidStats = overviewByVideoId.get(video.id);
              const rowClass = `w-full text-left py-2.5 px-2 sm:py-3 sm:px-3 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 transition ${
                isSelected ? 'bg-indigo-50/80' : isPosted ? 'hover:bg-slate-50 cursor-pointer' : ''
              }`;
              const rowContent = (
                <>
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    {video.publicUrl ? (
                      <video
                        muted
                        preload="metadata"
                        src={video.publicUrl}
                        className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg bg-slate-900 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                        <Film className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 line-clamp-2 sm:truncate break-words">
                        {video.productName || video.storageKey}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {video.note || video.affiliateLink}
                      </p>
                      {isPosted && vidStats && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px] text-slate-600">
                          <span className="font-medium text-slate-800">
                            {vidStats.totalViews.toLocaleString()} views · {vidStats.totalLikes.toLocaleString()} likes · {vidStats.totalComments.toLocaleString()} comments
                          </span>
                          <span className="text-slate-400">
                            {vidStats.platforms
                              .filter((p) => p.postStatus !== 'NOT_POSTED')
                              .map((p) => `${SHORT_PLATFORM_LABEL[p.platform]}: ${p.views.toLocaleString()}`)
                              .join(' · ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-[3.375rem] sm:pl-0">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                      {video.status}
                    </span>
                    {isPosted && (
                      <span className="text-xs font-medium text-indigo-600">
                        {isSelected ? 'Hide Analytics' : 'View Analytics'}
                      </span>
                    )}
                  </div>
                </>
              );

              return (
                <div key={video.id} className="py-1">
                  {!isPosted ? (
                    <div className={rowClass}>{rowContent}</div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedVideoId(isSelected ? null : video.id)}
                      className={rowClass}
                    >
                      {rowContent}
                    </button>
                  )}

                  {isSelected && (
                    <div className="mt-2 mb-2">
                      {loadingAnalytics && (
                        <Card>
                          <p className="text-sm text-slate-500">Loading analytics...</p>
                        </Card>
                      )}
                      {analyticsError && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-800">
                          <span>{formatRequestError(analyticsError, 'Failed to load video analytics.')}</span>
                          <button
                            type="button"
                            onClick={() => void refetchAnalytics()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                          >
                            <RefreshCw className="w-3 h-3" /> Retry
                          </button>
                        </div>
                      )}
                      {analytics && (
                        <VideoAnalyticsPanel
                          analytics={analytics}
                          isRefreshingLive={isRefreshingLive}
                          onClose={() => setSelectedVideoId(null)}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
