import { backendApi } from '../services/backendApi';
import React, { useState, useEffect } from 'react';
import {
  BookmarkCheck,
  Plus,
  Trash2,
  Download,
  Eye,
  Edit3,
  X,
  FileSpreadsheet,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Send
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { exportService } from '../services/exportService';
import PostCard from '../components/PostCard';

export default function MyPosts({
  onReopenPost,
  onNavigateToCreate,
  onShowToast,
  refreshTrigger
}) {
  const [posts, setPosts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewModalPost, setPreviewModalPost] = useState(null);
  const [publishingHistory, setPublishingHistory] = useState([]);
  const [retryingKey, setRetryingKey] = useState(null);

  const loadPublishingHistory = async () => {
    const res = await backendApi.getPublishedPosts(50);
    setPublishingHistory(res.posts || []);
  };

  const loadPosts = async () => {
    const list = storageService.getSavedPosts();
    setPosts(list);

    // Fetch posters persisted in PostgreSQL database
    try {
      const dbRes = await backendApi.getSavedPostersFromDb();
      if (dbRes && dbRes.posters && dbRes.posters.length > 0) {
        setPosts(prev => {
          const existingIds = new Set(prev.map(p => p.id || p.poster_id));
          const dbItems = dbRes.posters
            .filter(dp => !existingIds.has(dp.poster_id))
            .map(dp => ({
              id: dp.poster_id,
              headline: dp.title || dp.header,
              topic: dp.title,
              description: dp.description,
              dataUrl: dp.output_path || dp.image_url,
              styleId: dp.template_id,
              formatId: dp.aspect_ratio,
              savedAt: dp.rendered_at,
              source: 'PostgreSQL Database'
            }));
          return [...dbItems, ...prev];
        });
      }
    } catch (err) {
      console.warn('Could not sync with PostgreSQL:', err);
    }
  };

  useEffect(() => {
    loadPosts();
    loadPublishingHistory();
  }, [refreshTrigger]);

  const handleRetryPlatform = async (postId, platform) => {
    setRetryingKey(`${postId}:${platform}`);
    try {
      await backendApi.retryPostPlatform(postId, platform);
      await loadPublishingHistory();
      onShowToast?.({
        type: 'success',
        message: `Retried ${platform === 'google_business_profile' ? 'Google Business Profile' : 'LinkedIn'}`
      });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Retry failed.' });
    } finally {
      setRetryingKey(null);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this saved post?')) {
      storageService.deletePost(id);
      try {
        await backendApi.deletePosterFromDb(id);
      } catch (e) {
        // local-only delete fallback
      }
      loadPosts();
      onShowToast?.({ type: 'info', message: 'Post removed from library & database' });
    }
  };

  const handleExportAllCsv = () => {
    if (posts.length === 0) return;
    const ok = exportService.exportCsv(posts, 'my-saved-posts.csv');
    if (ok) {
      onShowToast?.({ type: 'success', message: 'Exported saved posts to CSV!' });
    }
  };

  // Filter posts
  const filteredPosts = posts.filter(p => {
    const q = searchQuery.toLowerCase();
    return (
      (p.headline && p.headline.toLowerCase().includes(q)) ||
      (p.topic && p.topic.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-display font-bold text-slate-900">My Posts Library</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              {posts.length} Saved
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            All posts and high-resolution graphics saved locally on your device. Zero cloud sync required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {posts.length > 0 && (
            <button
              type="button"
              onClick={handleExportAllCsv}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateToCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-display font-semibold text-xs shadow-md shadow-blue-500/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Post</span>
          </button>
        </div>
      </div>

      {/* Search Bar if posts exist */}
      {posts.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved posts by headline, topic, or keyword..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 shadow-sm"
          />
        </div>
      )}

      {/* Empty State */}
      {posts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-12 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <BookmarkCheck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-display font-bold text-slate-900">No Saved Posts Yet</h3>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Generate your first corporate post or bulk batch and click &quot;Save Post&quot; to keep it in your local library.
          </p>
          <button
            type="button"
            onClick={onNavigateToCreate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold text-sm shadow-md shadow-blue-500/25 active:scale-95 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate First Post</span>
          </button>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-500 text-sm">
          No saved posts matched &quot;{searchQuery}&quot;. Try another search.
        </div>
      ) : (
        /* Posts Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onEdit={onReopenPost}
              onDelete={handleDelete}
              onPreview={(p) => setPreviewModalPost(p)}
              onShowToast={onShowToast}
            />
          ))}
        </div>
      )}

      {/* Multi-Platform Publishing History */}
      {publishingHistory.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-display font-bold text-slate-900">
                Multi-Platform Publishing History
              </h3>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {publishingHistory.length} Dispatches
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {publishingHistory.map((item) => (
              <div
                key={item.post_id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {item.title || item.content?.slice(0, 80)}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      {item.scheduled_at
                        ? `Scheduled: ${new Date(item.scheduled_at).toLocaleString()} (${item.timezone})`
                        : `Created: ${new Date(item.created_at).toLocaleString()}`}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider bg-white border border-slate-200 text-slate-700 self-start sm:self-auto">
                    {item.overall_status?.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                        <th className="py-1.5 pr-4">Platform</th>
                        <th className="py-1.5 pr-4">Status</th>
                        <th className="py-1.5 pr-4">Details / Error</th>
                        <th className="py-1.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(item.platforms || []).map((plat) => {
                        const ps = item.platform_statuses?.[plat] || {};
                        const label = plat === 'google_business_profile' ? 'Google Business Profile' : 'LinkedIn';
                        const isOk = ps.status === 'published';
                        const isFailed = ps.status === 'failed';
                        return (
                          <tr key={plat} className="border-b border-slate-100 last:border-0">
                            <td className="py-2 pr-4 font-semibold text-slate-800">{label}</td>
                            <td className="py-2 pr-4">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                                  isOk ? 'text-emerald-700' : isFailed ? 'text-rose-700' : 'text-amber-700'
                                }`}
                              >
                                {isOk ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : isFailed ? (
                                  <AlertCircle className="w-3.5 h-3.5" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                                <span className="capitalize">{ps.status || 'pending'}</span>
                              </span>
                            </td>
                            <td className="py-2 pr-4 text-[11px] text-slate-600 max-w-md">
                              {ps.error_message ? (
                                <span className="text-rose-600">{ps.error_message}</span>
                              ) : ps.published_at ? (
                                <span>Published {new Date(ps.published_at).toLocaleString()}</span>
                              ) : (
                                <span>—</span>
                              )}
                            </td>
                            <td className="py-2 text-right">
                              {isFailed && (
                                <button
                                  type="button"
                                  disabled={retryingKey === `${item.post_id}:${plat}`}
                                  onClick={() => handleRetryPlatform(item.post_id, plat)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                                >
                                  <RefreshCw
                                    className={`w-3 h-3 ${retryingKey === `${item.post_id}:${plat}` ? 'animate-spin' : ''}`}
                                  />
                                  <span>Retry {plat === 'google_business_profile' ? 'Google' : 'LinkedIn'}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {previewModalPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewModalPost(null)}
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-slate-900 rounded-2xl border border-slate-800 p-4 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800 text-white mb-3">
              <span className="text-sm font-semibold truncate pr-4">{previewModalPost.headline}</span>
              <button
                onClick={() => setPreviewModalPost(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewModalPost.dataUrl}
              alt={previewModalPost.headline}
              className="max-h-[75vh] object-contain rounded-lg shadow-md"
            />
          </div>
        </div>
      )}
    </div>
  );
}
