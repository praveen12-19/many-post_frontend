import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { Eye, Heart, MessageCircle, ExternalLink, X } from 'lucide-react';
import { Platform, PlatformAnalytics, VideoAnalyticsResponse } from '../types';
import { Card } from './ui';

type TabKey = 'ALL' | Platform;

const PLATFORM_LABEL: Record<Platform, string> = {
  YOUTUBE: 'YouTube',
  INSTAGRAM: 'Instagram',
  FACEBOOK: 'Facebook',
};

const POST_STATUS_STYLE: Record<string, string> = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  NOT_POSTED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const POST_STATUS_TEXT: Record<string, string> = {
  PUBLISHED: 'Published',
  PENDING: 'Pending',
  FAILED: 'Failed',
  NOT_POSTED: 'Not Posted',
};

const MetricBox: React.FC<{
  label: string;
  value: number | string;
  icon: React.ReactNode;
}> = ({ label, value, icon }) => (
  <div className="p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-100">
    <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 mb-0.5 sm:mb-1">
      <span>{label}</span>
      {icon}
    </div>
    <p className="text-base sm:text-lg font-semibold text-slate-900">{value}</p>
  </div>
);

export const VideoAnalyticsPanel: React.FC<{
  analytics: VideoAnalyticsResponse;
  isRefreshingLive?: boolean;
  onClose: () => void;
}> = ({ analytics, isRefreshingLive = false, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabKey>('ALL');

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'ALL', label: 'All Platforms' },
    { key: 'YOUTUBE', label: 'YouTube' },
    { key: 'INSTAGRAM', label: 'Instagram' },
    { key: 'FACEBOOK', label: 'Facebook' },
  ];

  const selectedPlatform: PlatformAnalytics | undefined =
    activeTab === 'ALL' ? undefined : analytics.platforms.find((p) => p.platform === activeTab);

  const comparisonData = analytics.platforms.map((p) => ({
    name: PLATFORM_LABEL[p.platform],
    Views: p.views,
    Likes: p.likes,
  }));

  const historyData =
    selectedPlatform?.history.map((pt) => {
      const dt = new Date(pt.collectedAt);
      return {
        time: `${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        Views: pt.views,
        Likes: pt.likes,
      };
    }) || [];

  return (
    <Card
      title={analytics.productName || analytics.storageKey}
      action={
        <div className="flex items-center gap-2">
          {isRefreshingLive && (
            <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              Updating live...
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics"
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      }
      className="space-y-4"
    >
      {analytics.publicUrl && (
        <video
          controls
          preload="metadata"
          src={analytics.publicUrl}
          className="w-full max-h-64 rounded-lg bg-slate-950 object-contain"
        />
      )}

      {/* Platform Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'ALL' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {analytics.platforms.map((p) => (
              <div
                key={p.platform}
                className="p-3 sm:p-4 rounded-xl border border-slate-200 bg-white space-y-2.5 sm:space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {PLATFORM_LABEL[p.platform]}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      POST_STATUS_STYLE[p.postStatus] || POST_STATUS_STYLE.NOT_POSTED
                    }`}
                  >
                    {POST_STATUS_TEXT[p.postStatus] || p.postStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MetricBox
                    label="Views"
                    value={p.views.toLocaleString()}
                    icon={<Eye className="w-3.5 h-3.5 text-indigo-500" />}
                  />
                  <MetricBox
                    label="Likes"
                    value={p.likes.toLocaleString()}
                    icon={<Heart className="w-3.5 h-3.5 text-rose-500" />}
                  />
                </div>

                {p.postUrl && (
                  <a
                    href={p.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    View Post <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Views" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Likes" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {selectedPlatform && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {PLATFORM_LABEL[selectedPlatform.platform]}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                  POST_STATUS_STYLE[selectedPlatform.postStatus] || POST_STATUS_STYLE.NOT_POSTED
                }`}
              >
                {POST_STATUS_TEXT[selectedPlatform.postStatus] || selectedPlatform.postStatus}
              </span>
            </div>

            {selectedPlatform.postUrl && (
              <a
                href={selectedPlatform.postUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Open on {PLATFORM_LABEL[selectedPlatform.platform]} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {selectedPlatform.errorMessage && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {selectedPlatform.errorMessage}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricBox
              label="Views"
              value={selectedPlatform.views.toLocaleString()}
              icon={<Eye className="w-3.5 h-3.5 text-indigo-500" />}
            />
            <MetricBox
              label="Likes"
              value={selectedPlatform.likes.toLocaleString()}
              icon={<Heart className="w-3.5 h-3.5 text-rose-500" />}
            />
            <MetricBox
              label="Comments"
              value={selectedPlatform.comments.toLocaleString()}
              icon={<MessageCircle className="w-3.5 h-3.5 text-amber-500" />}
            />
            <MetricBox
              label={selectedPlatform.platform === 'YOUTUBE' ? 'Subs Gained' : 'Shares'}
              value={
                selectedPlatform.platform === 'YOUTUBE'
                  ? (selectedPlatform.subscribersGained ?? 0).toLocaleString()
                  : selectedPlatform.shares.toLocaleString()
              }
              icon={<Eye className="w-3.5 h-3.5 text-emerald-500" />}
            />
          </div>

          {historyData.length > 0 ? (
            <div className="h-52 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={historyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="Views" stroke="#4f46e5" strokeWidth={2} />
                  <Line type="monotone" dataKey="Likes" stroke="#f43f5e" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {selectedPlatform.postStatus === 'NOT_POSTED'
                ? 'Waiting for scheduled publish.'
                : 'No metric snapshots collected yet.'}
            </p>
          )}
        </div>
      )}
    </Card>
  );
};
