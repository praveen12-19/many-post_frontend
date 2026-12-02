import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getUploadSignature,
  registerVideo,
  uploadVideoDirectly,
  validateVideoFile,
} from '../api/videos';
import { Upload, Trash2, CheckCircle, AlertCircle, Film, ExternalLink } from 'lucide-react';
import { Card, ConfirmModal, StatusAlert, inputClass, labelClass } from '../components/ui';
import { VIDEOS_KEY, useDeleteVideo, useVideos } from '../hooks/useVideos';
import { Video } from '../types';

interface UploadItem {
  localId: string;
  file: File;
  affiliateLink: string;
  note: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error: string | null;
}

const STATUS_STYLE: Record<string, string> = {
  UPLOADED: 'bg-sky-50 text-sky-700 border-sky-200',
  PROCESSING: 'bg-amber-50 text-amber-700 border-amber-200',
  DRAFT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POSTED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const UploadPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: videosPage, isLoading: loadingVideos, error: videosError } = useVideos();
  const deleteMutation = useDeleteVideo();

  const [items, setItems] = useState<UploadItem[]>([]);
  const [selectionErrors, setSelectionErrors] = useState<string[]>([]);
  const [isUploadingAll, setIsUploadingAll] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Video | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const errors: string[] = [];
    const valid: UploadItem[] = [];

    for (const file of Array.from(e.target.files || [])) {
      const err = validateVideoFile(file);
      if (err) {
        errors.push(err);
      } else {
        valid.push({
          localId: crypto.randomUUID(),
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
    if (valid.length > 0) setItems((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const updateItem = (localId: string, patch: Partial<UploadItem>) =>
    setItems((prev) => prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item)));

  const handleUploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const pending = items.filter((i) => i.status === 'pending' || i.status === 'error');
    if (pending.length === 0) return;

    setIsUploadingAll(true);
    for (const item of pending) {
      updateItem(item.localId, { status: 'uploading', progress: 0, error: null });
      try {
        const sig = await getUploadSignature({
          fileName: item.file.name,
          contentType: item.file.type || 'video/mp4',
          fileSizeBytes: item.file.size,
        });

        const uploaded = await uploadVideoDirectly(sig, item.file, (progress) =>
          updateItem(item.localId, { progress })
        );

        await registerVideo({
          storageKey: uploaded.storageKey,
          publicUrl: uploaded.publicUrl,
          affiliateLink: item.affiliateLink.trim(),
          note: item.note.trim() || undefined,
          fileSizeBytes: item.file.size,
        });

        updateItem(item.localId, { status: 'done', progress: 100 });
        await queryClient.invalidateQueries({ queryKey: VIDEOS_KEY });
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
  const uploadedVideos = videosPage?.items || [];

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Upload</h1>
        <span className="text-xs text-slate-500">MP4 / MOV · Max 100 MB</span>
      </div>

      {selectionErrors.map((err, idx) => (
        <StatusAlert key={idx} type="error" message={err} />
      ))}

      <label className="block bg-white hover:bg-slate-50/80 border border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 text-center cursor-pointer transition">
        <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-full mb-2">
          <Upload className="w-5 h-5" />
        </div>
        <p className="text-sm font-medium text-slate-800">Choose videos</p>
        <input
          type="file"
          multiple
          accept=".mp4,.mov,video/mp4,video/quicktime"
          onChange={handleFileChange}
          className="hidden"
          data-testid="video-file-input"
        />
      </label>

      {items.length > 0 && (
        <form onSubmit={handleUploadAll} className="space-y-3">
          {items.map((item) => {
            const locked = item.status === 'uploading' || item.status === 'done';
            return (
              <Card key={item.localId} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Film className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-sm font-medium text-slate-900 truncate">{item.file.name}</span>
                    <span className="text-xs text-slate-400 shrink-0">
                      {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.status === 'done' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        <CheckCircle className="w-3.5 h-3.5" /> Uploaded
                      </span>
                    )}
                    {item.status !== 'uploading' && (
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.localId !== item.localId))}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        aria-label={`Remove ${item.file.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Affiliate Link (Optional, for website)</label>
                    <input
                      type="url"
                      disabled={locked}
                      value={item.affiliateLink}
                      onChange={(e) => updateItem(item.localId, { affiliateLink: e.target.value, error: null })}
                      placeholder="https://www.meesho.com/..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Note</label>
                    <input
                      type="text"
                      disabled={locked}
                      value={item.note}
                      onChange={(e) => updateItem(item.localId, { note: e.target.value })}
                      placeholder="e.g., Festive cotton kurti"
                      className={inputClass}
                    />
                  </div>
                </div>

                {(item.status === 'uploading' || item.status === 'done') && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-indigo-600 h-1.5 transition-all" style={{ width: `${item.progress}%` }} />
                    </div>
                    <span className="text-xs text-slate-500 w-9 text-right">{item.progress}%</span>
                  </div>
                )}

                {item.error && (
                  <p className="text-xs text-rose-600 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {item.error}
                  </p>
                )}
              </Card>
            );
          })}

          {hasPending && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUploadingAll}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm transition disabled:opacity-50"
              >
                {isUploadingAll ? 'Uploading...' : 'Upload & Register Videos'}
              </button>
            </div>
          )}
        </form>
      )}

      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            Uploaded Videos ({uploadedVideos.length})
          </h2>
        </div>

        {loadingVideos && <p className="text-sm text-slate-500">Loading videos...</p>}
        {videosError && <StatusAlert type="error" message="Failed to load uploaded videos." />}
        {!loadingVideos && !videosError && uploadedVideos.length === 0 && (
          <Card>
            <p className="text-sm text-slate-500 text-center py-4">No uploaded videos yet.</p>
          </Card>
        )}

        {uploadedVideos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uploadedVideos.map((video) => (
              <Card key={video.id} className="space-y-3">
                {video.publicUrl && (
                  <video
                    controls
                    preload="metadata"
                    src={video.publicUrl}
                    className="w-full h-64 rounded-lg bg-slate-950 object-contain"
                  />
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {video.productName || video.storageKey}
                    </p>
                    {video.note && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{video.note}</p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                      STATUS_STYLE[video.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {video.status}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                  <a
                    href={video.affiliateLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 truncate"
                  >
                    Affiliate link <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(video)}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 transition shrink-0"
                    aria-label={`Delete ${video.storageKey}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Video"
        message={`Are you sure you want to delete "${pendingDelete?.productName || pendingDelete?.storageKey || ''}"? This cannot be undone.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteMutation.mutate(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
};
