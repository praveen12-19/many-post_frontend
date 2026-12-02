import React, { useState } from 'react';
import { ExternalLink, RefreshCw, Send } from 'lucide-react';
import { Card, StatusAlert } from '../components/ui';
import { usePosts, useRetryPost, useRunPostNow } from '../hooks/usePosting';
import { PostRecord } from '../types';

const STATUS_STYLE: Record<PostRecord['status'], string> = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
};

export const PostsPage: React.FC = () => {
  const { data: postsPage, isLoading, error } = usePosts(0, 30);
  const runPostNow = useRunPostNow();
  const retryMutation = useRetryPost();
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const posts = postsPage?.items || [];

  const handleRunNow = () => {
    runPostNow.mutate(undefined, {
      onSuccess: (res) => {
        setNotice({
          type: res.videoStatus === 'FAILED' ? 'error' : 'success',
          text: res.message,
        });
      },
      onError: (err) => {
        setNotice({
          type: 'error',
          text: err instanceof Error ? err.message : 'Post Now failed',
        });
      },
    });
  };

  const handleRetry = (postId: string) => {
    retryMutation.mutate(postId, {
      onSuccess: (updated) => {
        setNotice({
          type: updated.status === 'PUBLISHED' ? 'success' : 'error',
          text:
            updated.status === 'PUBLISHED'
              ? `Retried ${updated.platform} post successfully.`
              : `Retry failed for ${updated.platform}: ${updated.errorMessage || 'Unknown error'}`,
        });
      },
      onError: (err) => {
        setNotice({
          type: 'error',
          text: err instanceof Error ? err.message : 'Retry failed',
        });
      },
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <h1 className="text-lg sm:text-xl font-semibold text-slate-900">Posts</h1>

        <button
          type="button"
          onClick={handleRunNow}
          disabled={runPostNow.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {runPostNow.isPending ? 'Posting...' : 'Post Now'}
        </button>
      </div>

      {notice && <StatusAlert type={notice.type} message={notice.text} />}
      {error && <StatusAlert type="error" message="Failed to load posts." />}

      <Card title={`Publish History (${posts.length})`}>
        {isLoading && <p className="text-sm text-slate-500">Loading posts...</p>}
        {!isLoading && !error && posts.length === 0 && (
          <p className="text-sm text-slate-500 py-4">No platform posts recorded yet.</p>
        )}

        {posts.length > 0 && (
          <div className="divide-y divide-slate-100">
            {posts.map((post) => (
              <div
                key={post.id}
                className="py-3.5 flex flex-wrap sm:flex-nowrap items-start justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      {post.platform}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLE[post.status]}`}
                    >
                      {post.status}
                    </span>
                    <span className="text-xs text-slate-400">Attempts: {post.attempts}</span>
                    {post.publishedAt && (
                      <span className="text-xs text-slate-400">
                        {new Date(post.publishedAt).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium text-slate-900 line-clamp-2 sm:truncate break-words">
                    {post.title || post.caption || `Video ${post.videoId}`}
                  </p>
                  {post.caption && post.title && (
                    <p className="text-xs text-slate-500 line-clamp-2">{post.caption}</p>
                  )}
                  {post.errorMessage && (
                    <p className="text-xs text-red-600">{post.errorMessage}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {post.postUrl && (
                    <a
                      href={post.postUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
                    >
                      View <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {post.status === 'FAILED' && (
                    <button
                      type="button"
                      onClick={() => handleRetry(post.id)}
                      disabled={retryMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
