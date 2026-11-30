import React, { useState } from 'react';
import {
  getUploadSignature,
  registerVideo,
  uploadVideoDirectly,
  validateVideoFile,
} from '../api/videos';
import { Upload, Trash2, CheckCircle, AlertCircle, Film } from 'lucide-react';

interface UploadQueueItem {
  localId: string;
  file: File;
  affiliateLink: string;
  note: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error: string | null;
}

export const UploadPage: React.FC = () => {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [selectionErrors, setSelectionErrors] = useState<string[]>([]);
  const [isUploadingAll, setIsUploadingAll] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const errors: string[] = [];
    const validItems: UploadQueueItem[] = [];

    for (const file of files) {
      const validationError = validateVideoFile(file);
      if (validationError) {
        errors.push(validationError);
      } else {
        validItems.push({
          localId: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          affiliateLink: '',
          note: '',
          progress: 0,
          status: 'pending',
          error: null,
        });
      }
    }

    setSelectionErrors(errors);
    if (validItems.length > 0) {
      setItems((prev) => [...prev, ...validItems]);
    }
    e.target.value = '';
  };

  const updateItem = (localId: string, patch: Partial<UploadQueueItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (localId: string) => {
    setItems((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleUploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const pendingItems = items.filter((i) => i.status === 'pending' || i.status === 'error');
    if (pendingItems.length === 0) return;

    const missingLinks = pendingItems.filter((i) => !i.affiliateLink.trim());
    if (missingLinks.length > 0) {
      for (const item of missingLinks) {
        updateItem(item.localId, { error: 'Affiliate link is required' });
      }
      return;
    }

    setIsUploadingAll(true);
    for (const item of pendingItems) {
      updateItem(item.localId, { status: 'uploading', progress: 0, error: null });
      try {
        const signature = await getUploadSignature({
          fileName: item.file.name,
          contentType: item.file.type || 'video/mp4',
          fileSizeBytes: item.file.size,
        });

        const uploaded = await uploadVideoDirectly(signature, item.file, (percent) => {
          updateItem(item.localId, { progress: percent });
        });

        await registerVideo({
          storageKey: uploaded.storageKey,
          publicUrl: uploaded.publicUrl,
          affiliateLink: item.affiliateLink.trim(),
          note: item.note.trim() || undefined,
          fileSizeBytes: item.file.size,
        });

        updateItem(item.localId, { status: 'done', progress: 100 });
      } catch (err: any) {
        const message =
          err.response?.data?.message ||
          err.response?.data?.error?.message ||
          err.message ||
          'Upload failed';
        updateItem(item.localId, { status: 'error', error: message });
      }
    }
    setIsUploadingAll(false);
  };

  const hasPending = items.some((i) => i.status === 'pending' || i.status === 'error');

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Upload Videos</h1>
        <p className="text-sm text-slate-500 mt-1">
          Select vertical MP4 or MOV product videos (max 100 MB each) and add Meesho affiliate links.
        </p>
      </div>

      {selectionErrors.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-sm text-rose-700">
          {selectionErrors.map((err, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white p-6 rounded-xl border border-dashed border-slate-300 text-center">
        <label className="cursor-pointer inline-flex flex-col items-center gap-2">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full">
            <Upload className="w-6 h-6" />
          </div>
          <span className="text-sm font-medium text-slate-800">
            Click to choose MP4 or MOV videos
          </span>
          <span className="text-xs text-slate-400">Up to 100 MB per video</span>
          <input
            type="file"
            multiple
            accept=".mp4,.mov,video/mp4,video/quicktime"
            onChange={handleFileChange}
            className="hidden"
            data-testid="video-file-input"
          />
        </label>
      </div>

      {items.length > 0 && (
        <form onSubmit={handleUploadAll} className="space-y-4">
          {items.map((item) => (
            <div
              key={item.localId}
              className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Film className="w-5 h-5 text-indigo-500 shrink-0" />
                  <div className="truncate">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.file.name}</p>
                    <p className="text-xs text-slate-500">
                      {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === 'done' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                      <CheckCircle className="w-3.5 h-3.5" /> Uploaded
                    </span>
                  )}
                  {item.status !== 'uploading' && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.localId)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Meesho Affiliate Link *
                  </label>
                  <input
                    type="url"
                    required
                    disabled={item.status === 'uploading' || item.status === 'done'}
                    value={item.affiliateLink}
                    onChange={(e) => updateItem(item.localId, { affiliateLink: e.target.value, error: null })}
                    placeholder="https://www.meesho.com/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Optional Note for AI
                  </label>
                  <input
                    type="text"
                    disabled={item.status === 'uploading' || item.status === 'done'}
                    value={item.note}
                    onChange={(e) => updateItem(item.localId, { note: e.target.value })}
                    placeholder="e.g., Festive cotton kurti set"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50"
                  />
                </div>
              </div>

              {(item.status === 'uploading' || item.status === 'done') && (
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-2 transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 text-right">{item.progress}%</p>
                </div>
              )}

              {item.error && (
                <p className="text-xs text-rose-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {item.error}
                </p>
              )}
            </div>
          ))}

          {hasPending && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUploadingAll}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-50"
              >
                {isUploadingAll ? 'Uploading...' : 'Upload & Register Videos'}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
};
