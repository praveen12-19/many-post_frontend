import React, { useEffect, useState } from 'react';
import { CaptionLanguage, Platform, UpdateSettingsPayload } from '../types';
import { PauseCircle, PlayCircle, Save, Link2, Unlink, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, StatusAlert, inputClass, labelClass } from '../components/ui';
import { useSettings, useTogglePause, useUpdateSettings } from '../hooks/useSettings';
import { useDisconnectYouTube, usePlatformStatuses } from '../hooks/usePosting';
import { startYouTubeConnect } from '../api/posting';

const PLATFORMS: Platform[] = ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'];
const SUGGESTED_SLOT_TIMES = ['09:00', '12:00', '15:00', '18:00', '20:00', '21:30'];

const splitCsv = (raw: string) =>
  raw.split(',').map((s) => s.trim()).filter(Boolean);

function toMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23) return null;
  return h * 60 + min;
}

function normalizeTimeInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{1,2}$/.test(trimmed)) {
    const h = Number(trimmed);
    if (h >= 0 && h <= 23) {
      return `${String(h).padStart(2, '0')}:00`;
    }
    return null;
  }
  const m = trimmed.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!m) return null;
  const h = Number(m[1]);
  if (h < 0 || h > 23) return null;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

function buildNextPostTimes(existing: string[], targetCount: number): string[] {
  const next = existing.slice(0, targetCount);
  while (next.length < targetCount) {
    const usedMins = next
      .map(toMinutes)
      .filter((v): v is number => v !== null);
    const candidate =
      SUGGESTED_SLOT_TIMES.find((t) => {
        const mins = toMinutes(t)!;
        return usedMins.every((u) => Math.abs(u - mins) >= 90);
      }) || '12:00';
    next.push(candidate);
  }
  return next;
}

export const SettingsPage: React.FC = () => {
  const { data: settings, isLoading, error } = useSettings();
  const updateMutation = useUpdateSettings();
  const togglePause = useTogglePause();
  const { data: platformStatuses, isLoading: loadingConnections } = usePlatformStatuses();
  const disconnectYouTube = useDisconnectYouTube();
  const [connectingYt, setConnectingYt] = useState(false);

  const [form, setForm] = useState<UpdateSettingsPayload>({
    postsPerDay: 1,
    postTimes: ['19:00'],
    paused: false,
    brandHandle: '',
    captionLanguage: 'en',
    categories: [],
    genders: ['Women', 'Men', 'Kids', 'Unisex'],
    imageSecond: 2.0,
    autoPublish: false,
    platformsEnabled: PLATFORMS,
    reportTime: '21:30',
    lowQueueThreshold: 2,
  });
  const [postsPerDayInput, setPostsPerDayInput] = useState('1');
  const [categoriesText, setCategoriesText] = useState('');
  const [gendersText, setGendersText] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!settings) return;
    setForm({
      postsPerDay: settings.postsPerDay,
      postTimes: settings.postTimes,
      paused: settings.paused,
      brandHandle: settings.brandHandle || '',
      captionLanguage: settings.captionLanguage,
      categories: settings.categories,
      genders: settings.genders,
      imageSecond: settings.imageSecond,
      autoPublish: settings.autoPublish,
      platformsEnabled: settings.platformsEnabled,
      reportTime: settings.reportTime,
      lowQueueThreshold: settings.lowQueueThreshold,
    });
    setPostsPerDayInput(String(settings.postsPerDay));
    setCategoriesText(settings.categories.join(', '));
    setGendersText(settings.genders.join(', '));
  }, [settings]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    if (type === 'success') setTimeout(() => setNotice(null), 3000);
  };

  const applyPostCount = (count: number) => {
    const clamped = Math.max(1, Math.min(6, count));
    setPostsPerDayInput(String(clamped));
    setForm((prev) => ({
      ...prev,
      postsPerDay: clamped,
      postTimes: buildNextPostTimes(prev.postTimes, clamped),
    }));
  };

  const handleCountInputChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (digits === '') {
      setPostsPerDayInput('');
      return;
    }
    const lastChar = digits.slice(-1);
    const parsed = parseInt(lastChar, 10);
    if (parsed >= 1 && parsed <= 6) {
      applyPostCount(parsed);
    }
  };

  const handleTimeChange = (idx: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      postTimes: prev.postTimes.map((t, i) => (i === idx ? value : t)),
    }));
  };

  const handleTimeBlur = (idx: number) => {
    const current = form.postTimes[idx] || '';
    const normalized = normalizeTimeInput(current);
    if (normalized && normalized !== current) {
      handleTimeChange(idx, normalized);
    }
  };

  const togglePlatform = (p: Platform) => {
    setForm((prev) => ({
      ...prev,
      platformsEnabled: prev.platformsEnabled.includes(p)
        ? prev.platformsEnabled.filter((x) => x !== p)
        : [...prev.platformsEnabled, p],
    }));
  };

  const handlePauseToggle = () => {
    if (!settings) return;
    const nextPaused = !settings.paused;
    togglePause.mutate(nextPaused, {
      onSuccess: () => showNotice('success', nextPaused ? 'Posting paused' : 'Posting resumed'),
      onError: () => showNotice('error', 'Failed to update status'),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    const finalCount = parseInt(postsPerDayInput, 10);
    if (!Number.isInteger(finalCount) || finalCount < 1 || finalCount > 6) {
      showNotice('error', 'Posts / Day must be a number between 1 and 6.');
      return;
    }

    const normalizedTimes: string[] = [];
    for (let i = 0; i < finalCount; i++) {
      const normalized = normalizeTimeInput(form.postTimes[i] || '');
      if (!normalized) {
        showNotice('error', `Invalid Post Time #${i + 1}. Use 24h HH:mm format (e.g. 09:00, 12:00, 15:00, 18:00).`);
        return;
      }
      normalizedTimes.push(normalized);
    }

    const normalizedReportTime = normalizeTimeInput(form.reportTime);
    if (!normalizedReportTime) {
      showNotice('error', 'Invalid Report Time. Use 24h HH:mm format (e.g. 21:30).');
      return;
    }

    updateMutation.mutate(
      {
        ...form,
        postsPerDay: finalCount,
        postTimes: normalizedTimes,
        reportTime: normalizedReportTime,
        paused: settings.paused,
        brandHandle: form.brandHandle?.trim() || null,
        categories: splitCsv(categoriesText),
        genders: splitCsv(gendersText),
      },
      {
        onSuccess: () => showNotice('success', 'Settings saved'),
        onError: (err: any) => showNotice('error', err.response?.data?.message || 'Save failed'),
      }
    );
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ytParam = params.get('youtube');
    if (ytParam === 'connected') {
      setNotice({ type: 'success', text: 'YouTube channel connected successfully.' });
    } else if (ytParam === 'error') {
      const reason = params.get('reason') || 'oauth_failed';
      setNotice({ type: 'error', text: `YouTube connection failed (${reason}).` });
    }
  }, []);

  const handleConnectYouTube = async () => {
    try {
      setConnectingYt(true);
      const { authorizationUrl } = await startYouTubeConnect(window.location.origin);
      window.location.href = authorizationUrl;
    } catch (err: any) {
      setConnectingYt(false);
      showNotice('error', err?.response?.data?.message || 'Unable to start YouTube OAuth connect');
    }
  };

  if (isLoading) return <div className="text-sm text-slate-500">Loading...</div>;
  if (error || !settings) return <StatusAlert type="error" message="Failed to load settings." />;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>

        <button
          type="button"
          onClick={handlePauseToggle}
          disabled={togglePause.isPending}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white shadow-sm transition disabled:opacity-50 ${
            settings.paused
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-amber-600 hover:bg-amber-700'
          }`}
        >
          {settings.paused ? <PlayCircle className="w-4 h-4" /> : <PauseCircle className="w-4 h-4" />}
          {settings.paused ? 'Resume Posting' : 'Pause Posting'}
        </button>
      </div>

      {notice && <StatusAlert type={notice.type} message={notice.text} />}

      <form onSubmit={handleSave} className="space-y-4">
        <Card title="Schedule (IST)">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="posts-per-day" className={labelClass}>Posts / Day (1–6)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease posts per day"
                  onClick={() => applyPostCount(form.postsPerDay - 1)}
                  disabled={form.postsPerDay <= 1}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 disabled:opacity-40"
                >
                  −
                </button>
                <input
                  id="posts-per-day"
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={postsPerDayInput}
                  onChange={(e) => handleCountInputChange(e.target.value)}
                  onBlur={() => {
                    if (!postsPerDayInput) setPostsPerDayInput(String(form.postsPerDay));
                  }}
                  placeholder="1-6"
                  className={`${inputClass} text-center font-medium`}
                />
                <button
                  type="button"
                  aria-label="Increase posts per day"
                  onClick={() => applyPostCount(form.postsPerDay + 1)}
                  disabled={form.postsPerDay >= 6}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="report-time" className={labelClass}>Report Time (IST)</label>
              <input
                id="report-time"
                type="text"
                inputMode="numeric"
                pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$"
                value={form.reportTime}
                onChange={(e) => setForm({ ...form, reportTime: e.target.value })}
                placeholder="21:30"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className={labelClass}>
              Post Times (24h IST, 90+ mins apart — e.g. 09:00, 12:00, 15:00, 18:00)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {form.postTimes.map((time, idx) => (
                <input
                  key={idx}
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  required
                  aria-label={`Post time ${idx + 1}`}
                  value={time}
                  onChange={(e) => handleTimeChange(idx, e.target.value)}
                  onBlur={() => handleTimeBlur(idx)}
                  placeholder="HH:mm"
                  className={`${inputClass} text-center font-medium`}
                />
              ))}
            </div>
          </div>
        </Card>

        <Card title="Platforms">
          <div className="flex flex-wrap gap-2.5">
            {PLATFORMS.map((p) => {
              const checked = form.platformsEnabled.includes(p);
              return (
                <label
                  key={p}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg border cursor-pointer text-xs font-semibold transition ${
                    checked
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePlatform(p)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  {p}
                </label>
              );
            })}
          </div>
        </Card>

        <Card title="Brand & Content">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Brand Handle</label>
              <input
                type="text"
                value={form.brandHandle || ''}
                onChange={(e) => setForm({ ...form, brandHandle: e.target.value })}
                placeholder="@meesho"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Caption Language</label>
              <select
                value={form.captionLanguage}
                onChange={(e) => setForm({ ...form, captionLanguage: e.target.value as CaptionLanguage })}
                className={inputClass}
              >
                <option value="en">English (en)</option>
                <option value="ta">Tamil (ta)</option>
                <option value="en-ta">Tanglish (en-ta)</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Categories</label>
              <input
                type="text"
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                placeholder="Kurtis, Sarees, Footwear"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Genders</label>
              <input
                type="text"
                value={gendersText}
                onChange={(e) => setGendersText(e.target.value)}
                placeholder="Women, Men, Kids, Unisex"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 items-end">
            <div>
              <label className={labelClass}>Frame Second</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="90"
                value={form.imageSecond}
                onChange={(e) => setForm({ ...form, imageSecond: parseFloat(e.target.value) || 2.0 })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Low Queue Alert</label>
              <input
                type="number"
                min="0"
                value={form.lowQueueThreshold}
                onChange={(e) => setForm({ ...form, lowQueueThreshold: parseInt(e.target.value, 10) || 0 })}
                className={inputClass}
              />
            </div>

            <label className="flex items-center gap-2 py-2 cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.autoPublish}
                onChange={(e) => setForm({ ...form, autoPublish: e.target.checked })}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <span>Auto Post</span>
            </label>
          </div>
        </Card>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <Card title="Platform Connections">
        {loadingConnections ? (
          <p className="text-sm text-slate-500">Checking connected platforms...</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {(platformStatuses || []).map((item) => (
              <div key={item.platform} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.platform}</span>
                    {item.connected ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                        <AlertCircle className="w-3 h-3" /> Not Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.accountLabel ? `${item.accountLabel} · ${item.detail}` : item.detail}
                  </p>
                </div>

                {item.platform === 'YOUTUBE' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConnectYouTube}
                      disabled={connectingYt}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition disabled:opacity-50"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {connectingYt ? 'Redirecting...' : item.connected ? 'Reconnect YouTube' : 'Connect YouTube'}
                    </button>
                    {item.connected && (
                      <button
                        type="button"
                        onClick={() =>
                          disconnectYouTube.mutate(undefined, {
                            onSuccess: () => showNotice('success', 'YouTube disconnected'),
                            onError: () => showNotice('error', 'Failed to disconnect YouTube'),
                          })
                        }
                        disabled={disconnectYouTube.isPending}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition disabled:opacity-50"
                      >
                        <Unlink className="w-3.5 h-3.5" /> Disconnect
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
