import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSettings } from '../api/settings';
import { Settings } from '../types';
import { Link } from 'react-router-dom';
import { Clock, Play, Pause, AlertTriangle, ArrowRight } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { data: settings } = useQuery<Settings>({
    queryKey: ['settings'],
    queryFn: getSettings,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Overview of Many Post automation</p>
        </div>
        {settings && (
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                settings.paused
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {settings.paused ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {settings.paused ? 'Posting Paused' : 'Posting Active'}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2 text-sm font-medium">
            <span>Posts Today</span>
            <Clock className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {settings?.todayOverride ?? settings?.postsPerDay ?? 1}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Slots: {settings?.postTimes?.join(', ') || '19:00'} IST
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2 text-sm font-medium">
            <span>Active Platforms</span>
            <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded font-semibold">
              {settings?.platformsEnabled?.length || 0}/3
            </span>
          </div>
          <p className="text-lg font-semibold text-slate-800 mt-1">
            {settings?.platformsEnabled?.join(', ') || 'None'}
          </p>
          <p className="text-xs text-slate-400 mt-1">Brand: {settings?.brandHandle || 'Not set'}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2 text-sm font-medium">
            <span>Quick Configuration</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-sm text-slate-600 mt-2">
            Configure upload pipeline, R2 credentials, and AI prompts in next phases.
          </p>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 mt-3"
          >
            Review Settings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
