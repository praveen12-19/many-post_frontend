import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, XCircle, Save, AlertTriangle } from 'lucide-react';
import { Card, StatusAlert, inputClass, labelClass } from '../components/ui';
import { useSettings } from '../hooks/useSettings';
import {
  useApproveDraft,
  useRegenerateCaptions,
  useRegenerateDraft,
  useRejectDraft,
  useUpdateDraft,
  useVideos,
} from '../hooks/useVideos';
import { Platform, Video } from '../types';
import { estimatePostLabels } from '../utils/queueSchedule';

const DraftReviewCard: React.FC<{
  draft: Video;
  categories: string[];
  genders: string[];
  onNotice: (type: 'success' | 'error', text: string) => void;
}> = ({ draft, categories, genders, onNotice }) => {
  const updateMutation = useUpdateDraft();
  const approveMutation = useApproveDraft();
  const rejectMutation = useRejectDraft();
  const regenerateMutation = useRegenerateDraft();
  const regenerateCaptionsMutation = useRegenerateCaptions();

  const [productName, setProductName] = useState(draft.productName || '');
  const [category, setCategory] = useState(draft.category || '');
  const [gender, setGender] = useState(draft.gender || '');
  const [description, setDescription] = useState(draft.description || '');
  const [affiliateLink, setAffiliateLink] = useState(draft.affiliateLink || '');
  const [imageSecond, setImageSecond] = useState<number>(draft.imageSecond ?? 2.0);
  const [igCaption, setIgCaption] = useState(draft.igCaption || '');
  const [fbCaption, setFbCaption] = useState(draft.fbCaption || '');
  const [ytTitle, setYtTitle] = useState(draft.ytTitle || '');
  const [ytDescription, setYtDescription] = useState(draft.ytDescription || '');
  const [captionTab, setCaptionTab] = useState<Platform>('INSTAGRAM');

  useEffect(() => {
    setProductName(draft.productName || '');
    setCategory(draft.category || '');
    setGender(draft.gender || '');
    setDescription(draft.description || '');
    setAffiliateLink(draft.affiliateLink || '');
    setImageSecond(draft.imageSecond ?? 2.0);
    setIgCaption(draft.igCaption || '');
    setFbCaption(draft.fbCaption || '');
    setYtTitle(draft.ytTitle || '');
    setYtDescription(draft.ytDescription || '');
  }, [draft]);

  const busy =
    updateMutation.isPending ||
    approveMutation.isPending ||
    rejectMutation.isPending ||
    regenerateMutation.isPending ||
    regenerateCaptionsMutation.isPending;

  const needsField = (val: string) => Boolean(draft.needsReview && !val.trim());
  const fieldStyle = (missing: boolean) =>
    missing ? `${inputClass} border-amber-400 bg-amber-50/40` : inputClass;

  const buildDraftPayload = () => ({
    productName,
    category,
    gender,
    description,
    affiliateLink,
    note: draft.note,
    imageSecond,
    igCaption,
    fbCaption,
    ytTitle,
    ytDescription,
  });

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync({
        id: draft.id,
        payload: buildDraftPayload(),
      });
      onNotice('success', 'Draft saved');
    } catch (err: any) {
      onNotice('error', err.response?.data?.message || 'Failed to save draft');
    }
  };

  const handleApprove = async () => {
    try {
      await updateMutation.mutateAsync({
        id: draft.id,
        payload: buildDraftPayload(),
      });
      await approveMutation.mutateAsync({ id: draft.id, imageSecond });
      onNotice('success', 'Draft approved and added to queue');
    } catch (err: any) {
      onNotice('error', err.response?.data?.message || 'Failed to approve draft');
    }
  };

  const handleRegenerateCaptions = async () => {
    try {
      await updateMutation.mutateAsync({
        id: draft.id,
        payload: buildDraftPayload(),
      });
      await regenerateCaptionsMutation.mutateAsync(draft.id);
      onNotice('success', 'AI captions generated');
    } catch (err: any) {
      onNotice('error', err.response?.data?.message || 'Failed to generate captions');
    }
  };

  const handleRegenerate = async () => {
    try {
      await regenerateMutation.mutateAsync(draft.id);
      onNotice('success', 'Draft regenerated with AI');
    } catch (err: any) {
      onNotice('error', err.response?.data?.message || 'Regeneration failed');
    }
  };

  const handleReject = async () => {
    try {
      await rejectMutation.mutateAsync(draft.id);
      onNotice('success', 'Draft rejected');
    } catch (err: any) {
      onNotice('error', err.response?.data?.message || 'Failed to reject draft');
    }
  };

  return (
    <Card
      title={productName || draft.storageKey}
      action={
        draft.needsReview && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" /> Needs review
          </span>
        )
      }
      className="space-y-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          {draft.publicUrl && (
            <video
              controls
              preload="metadata"
              src={draft.publicUrl}
              className="w-full h-72 rounded-lg bg-slate-950 object-contain"
            />
          )}

          {draft.candidateImages && draft.candidateImages.length > 0 && (
            <div>
              <p className={labelClass}>Website Product Reference Image</p>
              <div className="grid grid-cols-3 gap-2">
                {draft.candidateImages.map((cand) => {
                  const selected = Math.abs(imageSecond - cand.second) < 0.2;
                  return (
                    <button
                      key={cand.storageKey}
                      type="button"
                      onClick={() => setImageSecond(cand.second)}
                      className={`rounded-lg overflow-hidden border-2 transition ${selected ? 'border-indigo-600 ring-2 ring-indigo-500/30' : 'border-slate-200'
                        }`}
                    >
                      <img
                        src={cand.imageUrl}
                        alt={`Frame at ${cand.second}s`}
                        className="w-full h-20 object-cover"
                      />
                      <span className="block text-[11px] font-medium py-0.5 bg-slate-50 text-slate-700">
                        {cand.second}s
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div>
            <label className={labelClass}>Product Name</label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Enter product name"
              className={fieldStyle(needsField(productName))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={fieldStyle(needsField(category) && categories.length > 0)}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className={fieldStyle(needsField(gender))}
              >
                <option value="">Select gender</option>
                {genders.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="2 to 4 sentences describing the product"
              className={fieldStyle(needsField(description))}
            />
          </div>

          <div>
            <label className={labelClass}>Affiliate Link</label>
            <input
              type="url"
              value={affiliateLink}
              onChange={(e) => setAffiliateLink(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>AI Social Captions</span>
              <div className="flex items-center gap-1.5">
                {(['INSTAGRAM', 'FACEBOOK', 'YOUTUBE'] as Platform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCaptionTab(p)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${captionTab === p
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    {p === 'INSTAGRAM' ? 'Instagram' : p === 'FACEBOOK' ? 'Facebook' : 'YouTube'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRegenerateCaptions}
                  disabled={busy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3" /> Generate Captions
                </button>
              </div>
            </div>

            {captionTab === 'INSTAGRAM' && (
              <textarea
                rows={4}
                value={igCaption}
                onChange={(e) => setIgCaption(e.target.value)}
                placeholder="AI-generated Instagram caption will appear here (or click Generate Captions)"
                className={inputClass}
              />
            )}

            {captionTab === 'FACEBOOK' && (
              <textarea
                rows={4}
                value={fbCaption}
                onChange={(e) => setFbCaption(e.target.value)}
                placeholder="AI-generated Facebook caption will appear here (or click Generate Captions)"
                className={inputClass}
              />
            )}

            {captionTab === 'YOUTUBE' && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  placeholder="YouTube Shorts title"
                  className={inputClass}
                />
                <textarea
                  rows={3}
                  value={ytDescription}
                  onChange={(e) => setYtDescription(e.target.value)}
                  placeholder="YouTube Shorts description will appear here (or click Generate Captions)"
                  className={inputClass}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleReject}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-xs font-medium text-slate-700 hover:text-rose-700 transition disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate with AI
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button
              type="button"
              onClick={handleApprove}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-sm transition disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> Approve
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export const DraftsPage: React.FC = () => {
  const { data: draftsPage, isLoading, error } = useVideos('DRAFT', 0, 50);
  const { data: settings } = useSettings();
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const drafts = draftsPage?.items || [];
  const categories = settings?.categories || [];
  const genders = settings?.genders || ['Women', 'Men', 'Kids', 'Unisex'];
  const nextSlotLabel = settings && !settings.paused ? estimatePostLabels(1, settings)[0] : null;

  const handleNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    if (type === 'success') setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-slate-900">Drafts ({drafts.length})</h1>
        {nextSlotLabel && (
          <span className="text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-1 rounded-full">
            Next slot: {nextSlotLabel} (approve at least 30 mins before)
          </span>
        )}
      </div>

      {notice && <StatusAlert type={notice.type} message={notice.text} />}
      {isLoading && <p className="text-sm text-slate-500">Loading drafts...</p>}
      {error && <StatusAlert type="error" message="Failed to load drafts." />}

      {!isLoading && !error && drafts.length === 0 && (
        <Card>
          <p className="text-sm text-slate-500 text-center py-6">
            No drafts waiting for review.
          </p>
        </Card>
      )}

      <div className="space-y-4">
        {drafts.map((draft) => (
          <DraftReviewCard
            key={draft.id}
            draft={draft}
            categories={categories}
            genders={genders}
            onNotice={handleNotice}
          />
        ))}
      </div>
    </div>
  );
};
