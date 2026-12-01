import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Play, Pause, Upload, SlidersHorizontal, ArrowRight, BarChart3, Film } from 'lucide-react';
import { Card, StatusAlert } from '../components/ui';
import { VideoAnalyticsPanel } from '../components/VideoAnalyticsPanel';
import { useSettings, useTogglePause } from '../hooks/useSettings';
import { useVideoAnalytics, useVideos } from '../hooks/useVideos';

export const DashboardPage: React.FC = () => {
  const { data: settings, isLoading: loadingSettings } = useSettings();
  const togglePause = useTogglePause();
  const { data: videosPage, isLoading: loadingVideos, error: videosError } = useVideos();

  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const {
    data: analytics,
    isLoading: loadingAnalytics,
    error: analyticsError,
  } = useVideoAnalytics(selectedVideoId);

  if (loadingSettings) {
    return <div className="text-sm text-slate-500">Loading...</div>;
  }

  const videos = videosPage?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>

        {settings && (
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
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
              className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
            >
              {settings.paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Posts Today" action={<Clock className="w-4 h-4 text-indigo-500" />}>
          <p className="text-3xl font-semibold text-slate-900">
            {settings?.todayOverride ?? settings?.postsPerDay ?? 1}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {(settings?.postTimes || ['19:00']).map((time) => (
              <span
                key={time}
                className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {time} IST
              </span>
            ))}
          </div>
        </Card>

        <Card
          title="Platforms"
          action={
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              {settings?.platformsEnabled?.length || 0}/3
            </span>
          }
        >
          <div className="flex flex-wrap gap-1.5">
            {settings?.platformsEnabled?.length ? (
              settings.platformsEnabled.map((platform) => (
                <span
                  key={platform}
                  className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium"
                >
                  {platform}
                </span>
              ))
            ) : (
              <span className="text-sm text-slate-400">None</span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-3">
            Brand: <span className="text-slate-800 font-medium">{settings?.brandHandle || '—'}</span>
          </p>
        </Card>

        <Card title="Quick Actions">
          <div className="space-y-2">
            <Link
              to="/upload"
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 hover:bg-indigo-50 text-sm font-medium text-slate-700 hover:text-indigo-700 transition"
            >
              <span className="inline-flex items-center gap-2">
                <Upload className="w-4 h-4" /> Upload Videos
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/settings"
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 hover:bg-indigo-50 text-sm font-medium text-slate-700 hover:text-indigo-700 transition"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Settings
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Uploaded Videos & Click-to-Analyze */}
      <Card
        title={`Uploaded Videos (${videos.length})`}
        action={<BarChart3 className="w-4 h-4 text-indigo-500" />}
      >
        {loadingVideos && <p className="text-sm text-slate-500">Loading videos...</p>}
        {videosError && <StatusAlert type="error" message="Failed to load uploaded videos." />}
        {!loadingVideos && !videosError && videos.length === 0 && (
          <p className="text-sm text-slate-500 py-3">No videos uploaded yet.</p>
        )}

        {videos.length > 0 && (
          <div className="divide-y divide-slate-100">
            {videos.map((video) => {
              const isSelected = selectedVideoId === video.id;
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setSelectedVideoId(isSelected ? null : video.id)}
                  className={`w-full text-left py-3 px-3 rounded-lg flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition ${
                    isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {video.publicUrl ? (
                      <video
                        muted
                        preload="metadata"
                        src={video.publicUrl}
                        className="w-14 h-14 rounded-lg bg-slate-900 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                        <Film className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {video.productName || video.storageKey}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {video.note || video.affiliateLink}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                      {video.status}
                    </span>
                    <span className="text-xs font-medium text-indigo-600">
                      {isSelected ? 'Hide Analytics' : 'View Analytics'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {selectedVideoId && loadingAnalytics && (
        <Card>
          <p className="text-sm text-slate-500">Loading analytics...</p>
        </Card>
      )}
      {selectedVideoId && analyticsError && (
        <StatusAlert type="error" message="Failed to load video analytics." />
      )}
      {selectedVideoId && analytics && (
        <VideoAnalyticsPanel
          analytics={analytics}
          onClose={() => setSelectedVideoId(null)}
        />
      )}
    </div>
  );
};
