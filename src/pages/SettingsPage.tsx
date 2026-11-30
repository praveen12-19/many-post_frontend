import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSettings, updateSettings, pausePosting, resumePosting } from '../api/settings';
import { Settings, CaptionLanguage, Platform } from '../types';
import { PauseCircle, PlayCircle, Save, CheckCircle, AlertCircle } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: settings, isLoading, error } = useQuery<Settings>({
    queryKey: ['settings'],
    queryFn: getSettings,
  });

  const [postsPerDay, setPostsPerDay] = useState<number>(1);
  const [postTimes, setPostTimes] = useState<string[]>(['19:00']);
  const [brandHandle, setBrandHandle] = useState<string>('');
  const [captionLanguage, setCaptionLanguage] = useState<CaptionLanguage>('en');
  const [categoriesText, setCategoriesText] = useState<string>('');
  const [gendersText, setGendersText] = useState<string>('');
  const [imageSecond, setImageSecond] = useState<number>(2.0);
  const [autoPublish, setAutoPublish] = useState<boolean>(false);
  const [platformsEnabled, setPlatformsEnabled] = useState<Platform[]>(['INSTAGRAM', 'YOUTUBE', 'FACEBOOK']);
  const [reportTime, setReportTime] = useState<string>('21:30');
  const [lowQueueThreshold, setLowQueueThreshold] = useState<number>(2);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (settings) {
      setPostsPerDay(settings.postsPerDay);
      setPostTimes(settings.postTimes);
      setBrandHandle(settings.brandHandle || '');
      setCaptionLanguage(settings.captionLanguage);
      setCategoriesText(settings.categories.join(', '));
      setGendersText(settings.genders.join(', '));
      setImageSecond(settings.imageSecond);
      setAutoPublish(settings.autoPublish);
      setPlatformsEnabled(settings.platformsEnabled);
      setReportTime(settings.reportTime);
      setLowQueueThreshold(settings.lowQueueThreshold);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings'], updated);
      setStatusMessage({ type: 'success', text: 'Settings updated successfully' });
      setTimeout(() => setStatusMessage(null), 3500);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Failed to update settings';
      setStatusMessage({ type: 'error', text: msg });
    },
  });

  const pauseMutation = useMutation({
    mutationFn: pausePosting,
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings'], updated);
      setStatusMessage({ type: 'success', text: 'Posting paused' });
      setTimeout(() => setStatusMessage(null), 3000);
    },
  });

  const resumeMutation = useMutation({
    mutationFn: resumePosting,
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings'], updated);
      setStatusMessage({ type: 'success', text: 'Posting resumed' });
      setTimeout(() => setStatusMessage(null), 3000);
    },
  });

  const handlePostCountChange = (count: number) => {
    setPostsPerDay(count);
    if (count > postTimes.length) {
      const extraCount = count - postTimes.length;
      const newTimes = [...postTimes];
      for (let i = 0; i < extraCount; i++) {
        newTimes.push('12:00');
      }
      setPostTimes(newTimes);
    } else {
      setPostTimes(postTimes.slice(0, count));
    }
  };

  const handleTimeChange = (index: number, val: string) => {
    const updated = [...postTimes];
    updated[index] = val;
    setPostTimes(updated);
  };

  const togglePlatform = (p: Platform) => {
    if (platformsEnabled.includes(p)) {
      setPlatformsEnabled(platformsEnabled.filter((x) => x !== p));
    } else {
      setPlatformsEnabled([...platformsEnabled, p]);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    const categories = categoriesText
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const genders = gendersText
      .split(',')
      .map((g) => g.trim())
      .filter((g) => g.length > 0);

    updateMutation.mutate({
      postsPerDay,
      postTimes,
      paused: settings.paused,
      brandHandle: brandHandle ? brandHandle.trim() : null,
      captionLanguage,
      categories,
      genders,
      imageSecond,
      autoPublish,
      platformsEnabled,
      reportTime,
      lowQueueThreshold,
    });
  };

  if (isLoading) {
    return <div className="p-8 text-slate-500">Loading settings...</div>;
  }

  if (error || !settings) {
    return (
      <div className="p-8 text-rose-600 flex items-center gap-2">
        <AlertCircle className="w-5 h-5" />
        Failed to load settings. Ensure backend is running and you are logged in.
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure posting cadence, platforms, AI guidelines, and daily reports
          </p>
        </div>

        <div className="flex items-center gap-3">
          {settings.paused ? (
            <button
              onClick={() => resumeMutation.mutate()}
              disabled={resumeMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
            >
              <PlayCircle className="w-4 h-4" />
              Resume Posting
            </button>
          ) : (
            <button
              onClick={() => pauseMutation.mutate()}
              disabled={pauseMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
            >
              <PauseCircle className="w-4 h-4" />
              Pause Posting
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Posting Schedule Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Posting Cadence (IST)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Posts Per Day (1 to 6)
              </label>
              <input
                type="number"
                min={1}
                max={6}
                value={postsPerDay}
                onChange={(e) => handlePostCountChange(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Daily Report Time (IST)
              </label>
              <input
                type="text"
                pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$"
                value={reportTime}
                onChange={(e) => setReportTime(e.target.value)}
                placeholder="21:30"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Post Times ({postTimes.length} required, at least 90 mins apart)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {postTimes.map((time, idx) => (
                <div key={idx}>
                  <span className="block text-xs text-slate-500 mb-1">Slot #{idx + 1}</span>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => handleTimeChange(idx, e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Enabled Platforms */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Platforms Enabled
          </h2>

          <div className="flex flex-wrap gap-4">
            {(['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'] as Platform[]).map((p) => {
              const checked = platformsEnabled.includes(p);
              return (
                <label
                  key={p}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer text-sm font-medium transition ${
                    checked
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePlatform(p)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{p}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Brand & AI Preferences */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Brand & AI Content Rules
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Official Meesho Brand Handle
              </label>
              <input
                type="text"
                value={brandHandle}
                onChange={(e) => setBrandHandle(e.target.value)}
                placeholder="@meesho"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Caption Language
              </label>
              <select
                value={captionLanguage}
                onChange={(e) => setCaptionLanguage(e.target.value as CaptionLanguage)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                <option value="en">English (en)</option>
                <option value="ta">Tamil (ta)</option>
                <option value="en-ta">Tanglish / Mixed (en-ta)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Categories (comma-separated, AI strictly picks from here)
              </label>
              <input
                type="text"
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                placeholder="Kurtis, Sarees, Western Wear, Footwear"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Genders (comma-separated)
              </label>
              <input
                type="text"
                value={gendersText}
                onChange={(e) => setGendersText(e.target.value)}
                placeholder="Women, Men, Kids, Unisex"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Default Frame Second (e.g. 2.0)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="90"
                value={imageSecond}
                onChange={(e) => setImageSecond(parseFloat(e.target.value) || 2.0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Low Queue Threshold
              </label>
              <input
                type="number"
                min="0"
                value={lowQueueThreshold}
                onChange={(e) => setLowQueueThreshold(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={autoPublish}
                  onChange={(e) => setAutoPublish(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <span>Auto-Publish (Skip draft approval)</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
