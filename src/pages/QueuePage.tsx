import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, SkipForward, Trash2, Calendar, Film, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, ConfirmModal, StatusAlert } from '../components/ui';
import { useSettings } from '../hooks/useSettings';
import { useDeleteVideo, useReorderQueue, useSkipVideo, useVideos } from '../hooks/useVideos';
import { Video } from '../types';
import { estimatePostLabels } from '../utils/queueSchedule';

const SortableQueueRow: React.FC<{
  video: Video;
  index: number;
  estimate: string;
  expanded: boolean;
  onToggleExpand: (id: string) => void;
  onSkip: (id: string) => void;
  onDelete: (id: string) => void;
  busy: boolean;
}> = ({ video, index, estimate, expanded, onToggleExpand, onSkip, onDelete, busy }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: video.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white rounded-xl border border-slate-200/80 p-3 sm:p-4 shadow-sm ${
        isDragging ? 'opacity-70 ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${video.productName || video.storageKey}`}
            className="p-1.5 mt-1 sm:mt-0 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing rounded shrink-0"
          >
            <GripVertical className="w-4 h-4" />
          </button>

          <span className="mt-1.5 sm:mt-0 text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full shrink-0">
            #{index + 1}
          </span>

          {video.imageUrl ? (
            <img
              src={video.imageUrl}
              alt={video.productName || 'Product'}
              className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <Film className="w-4 h-4 text-slate-400" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onToggleExpand(video.id)}
              aria-expanded={expanded}
              className="inline-flex items-start sm:items-center gap-1.5 text-left text-sm font-medium text-slate-900 hover:text-indigo-600 transition w-full"
            >
              <span className="break-words leading-snug">
                {video.productName || video.storageKey}
              </span>
              {expanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
              )}
            </button>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{estimate}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <button
            type="button"
            onClick={() => onSkip(video.id)}
            disabled={busy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 hover:border-amber-200 text-xs font-medium text-slate-700 hover:text-amber-700 transition disabled:opacity-50"
          >
            <SkipForward className="w-3.5 h-3.5" /> Skip
          </button>
          <button
            type="button"
            onClick={() => onDelete(video.id)}
            disabled={busy}
            aria-label={`Delete ${video.productName || video.storageKey}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-xs font-medium text-slate-600 hover:text-rose-700 transition disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-pink-700">
              Instagram Caption
            </p>
            <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">
              {video.igCaption?.trim() || 'No saved caption yet (will auto-generate on publish).'}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
              Facebook Caption
            </p>
            <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">
              {video.fbCaption?.trim() || 'No saved caption yet (will auto-generate on publish).'}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
              YouTube Shorts
            </p>
            {video.ytTitle?.trim() && (
              <p className="text-xs font-semibold text-slate-900">{video.ytTitle.trim()}</p>
            )}
            <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">
              {video.ytDescription?.trim() || 'No saved caption yet (will auto-generate on publish).'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export const QueuePage: React.FC = () => {
  const { data: queuePage, isLoading, error } = useVideos('APPROVED', 0, 100);
  const { data: settings } = useSettings();
  const reorderMutation = useReorderQueue();
  const skipMutation = useSkipVideo();
  const deleteMutation = useDeleteVideo();
  const [pendingDelete, setPendingDelete] = useState<Video | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const items = queuePage?.items || [];
  const estimates = estimatePostLabels(items.length, settings);
  const busy = reorderMutation.isPending || skipMutation.isPending || deleteMutation.isPending;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const next = arrayMove(items, oldIndex, newIndex);
    reorderMutation.mutate(next.map((v) => v.id));
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Queue ({items.length})</h1>
        {settings?.paused && (
          <span className="text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full">
            Paused
          </span>
        )}
      </div>

      {reorderMutation.isError && <StatusAlert type="error" message="Failed to reorder queue." />}
      {skipMutation.isError && <StatusAlert type="error" message="Failed to skip video." />}
      {deleteMutation.isError && <StatusAlert type="error" message="Failed to delete video." />}

      {isLoading && <p className="text-sm text-slate-500">Loading queue...</p>}
      {error && <StatusAlert type="error" message="Failed to load queue." />}

      {!isLoading && !error && items.length === 0 && (
        <Card>
          <p className="text-sm text-slate-500 text-center py-6">
            No approved videos in the queue yet.
          </p>
        </Card>
      )}

      {items.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((v) => v.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2.5">
              {items.map((video, idx) => (
                <SortableQueueRow
                  key={video.id}
                  video={video}
                  index={idx}
                  estimate={estimates[idx] || 'Scheduled'}
                  expanded={Boolean(expandedIds[video.id])}
                  onToggleExpand={toggleExpand}
                  onSkip={(id) => skipMutation.mutate(id)}
                  onDelete={(id) => {
                    const target = items.find((v) => v.id === id) || null;
                    setPendingDelete(target);
                  }}
                  busy={busy}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Video"
        message={`Are you sure you want to delete "${pendingDelete?.productName || pendingDelete?.storageKey || ''}" from the queue? This cannot be undone.`}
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
