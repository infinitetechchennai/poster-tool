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
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [platformFilter, setPlatformFilter] = useState(() => new URLSearchParams(window.location.search).get('platform') || 'ALL');
  const [batchFilter, setBatchFilter] = useState(() => new URLSearchParams(window.location.search).get('batch') || 'ALL');
  const [publishStatusFilter, setPublishStatusFilter] = useState(() => new URLSearchParams(window.location.search).get('status') || 'ALL');

  useEffect(() => {
    if (!window.location.pathname.startsWith('/my-posts')) return;
    const url = new URL(window.location.href);
    if (searchQuery) url.searchParams.set('q', searchQuery); else url.searchParams.delete('q');
    if (platformFilter !== 'ALL') url.searchParams.set('platform', platformFilter); else url.searchParams.delete('platform');
    if (batchFilter !== 'ALL') url.searchParams.set('batch', batchFilter); else url.searchParams.delete('batch');
    if (publishStatusFilter !== 'ALL') url.searchParams.set('status', publishStatusFilter); else url.searchParams.delete('status');
    window.history.replaceState({}, '', url.pathname + url.search);
  }, [searchQuery, platformFilter, batchFilter, publishStatusFilter]);

  useEffect(() => {
    const onPop = () => {
      const sp = new URLSearchParams(window.location.search);
      setSearchQuery(sp.get('q') || '');
      setPlatformFilter(sp.get('platform') || 'ALL');
      setBatchFilter(sp.get('batch') || 'ALL');
      setPublishStatusFilter(sp.get('status') || 'ALL');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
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

    // Fetch posters persisted in PostgreSQL database (legacy + v2)
    try {
      const [dbRes, v2Posters, v2Contents] = await Promise.all([
        backendApi.getSavedPostersFromDb(),
        backendApi.listPostersV2(null, 200),
        backendApi.listContentsV2({ limit: 200 }),
      ]);

      const contentById = new Map((v2Contents || []).map((c) => [c.content_id, c]));

      setPosts((prev) => {
        const seenIds = new Set(prev.map((p) => p.id || p.poster_id || p.contentId));
        const seenPaths = new Set(prev.map((p) => p.output_path || p.dataUrl).filter(Boolean));
        const merged = [...prev];

        for (const vp of v2Posters || []) {
          if (seenIds.has(vp.poster_id) || (vp.output_path && seenPaths.has(vp.output_path))) continue;
          const cMeta = vp.content_id ? contentById.get(vp.content_id) : null;
          seenIds.add(vp.poster_id);
          if (vp.output_path) seenPaths.add(vp.output_path);
          merged.push({
            id: vp.poster_id,
            contentId: vp.content_id,
            currentVersionId: vp.version_id,
            currentVersionNumber: cMeta?.current_version_number || 1,
            reviewStatus: vp.review_status || cMeta?.review_status || 'draft',
            keyword_id: vp.keyword_id || cMeta?.keyword_id || '',
            original_keyword: vp.original_keyword || cMeta?.topic || '',
            batchId: vp.batch_id || cMeta?.batch_id || null,
            platform: vp.platform || cMeta?.platform || 'Instagram',
            publishingStatus: vp.publishing_status || 'saved',
            externalPostId: vp.external_post_id || null,
            externalPostUrl: vp.external_post_url || null,
            headline: vp.headline || cMeta?.topic || 'Saved Poster',
            subheadline: vp.subheadline || '',
            topic: vp.original_keyword || cMeta?.topic || 'Saved Poster',
            description: vp.description || '',
            points: Array.isArray(vp.points) ? vp.points : [],
            keyPoints: Array.isArray(vp.points) ? vp.points : [],
            cta: vp.cta || '',
            caption: vp.linkedin_caption || '',
            hashtags: Array.isArray(vp.hashtags) ? vp.hashtags : [],
            category: vp.category || cMeta?.category || 'services',
            dataUrl: (vp.output_path && vp.output_path.includes('output_posters/') && !vp.output_path.startsWith('/output_posters/'))
              ? `/output_posters/${vp.output_path.split('output_posters/')[1].replace(/^\/+/, '')}`
              : vp.output_path,
            output_path: vp.output_path,
            styleId: vp.template_id || cMeta?.template_id || 'signature-orange-1080',
            formatId: vp.format_id || cMeta?.format_id || 'instagram-square',
            savedAt: vp.rendered_at,
            source: 'PostgreSQL v2',
          });
        }

        for (const dp of dbRes?.posters || []) {
          if (seenIds.has(dp.poster_id) || (dp.output_path && seenPaths.has(dp.output_path))) continue;
          seenIds.add(dp.poster_id);
          if (dp.output_path) seenPaths.add(dp.output_path);
          merged.push({
            id: dp.poster_id,
            headline: dp.title || dp.header,
            topic: dp.title,
            description: dp.description,
            dataUrl: (() => {
              const raw = dp.output_path || dp.image_url || '';
              if (raw.includes('output_posters/') && !raw.startsWith('/output_posters/')) {
                return `/output_posters/${raw.split('output_posters/')[1].replace(/^\/+/, '')}`;
              }
              return raw;
            })(),
            output_path: dp.output_path,
            styleId: dp.template_id,
            formatId: dp.aspect_ratio,
            savedAt: dp.rendered_at,
            source: 'PostgreSQL Database',
          });
        }

        return merged;
      });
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

  const availablePlatforms = Array.from(new Set(posts.map((p) => p.platform).filter(Boolean))).sort();
  const availableBatches = Array.from(new Set(posts.map((p) => p.batchId).filter(Boolean)));
  const availablePubStatuses = Array.from(new Set(posts.map((p) => p.publishingStatus).filter(Boolean))).sort();

  // Filter posts
  const filteredPosts = posts.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || (
      (p.headline && p.headline.toLowerCase().includes(q)) ||
      (p.topic && p.topic.toLowerCase().includes(q)) ||
      (p.original_keyword && p.original_keyword.toLowerCase().includes(q)) ||
      (p.keyword_id && p.keyword_id.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
    const matchesPlatform = platformFilter === 'ALL' || (p.platform || '').toLowerCase() === platformFilter.toLowerCase();
    const matchesBatch = batchFilter === 'ALL' || String(p.batchId || '') === batchFilter;
    const matchesPub = publishStatusFilter === 'ALL' || (p.publishingStatus || '').toLowerCase() === publishStatusFilter.toLowerCase();
    return matchesSearch && matchesPlatform && matchesBatch && matchesPub;
  });

  const handleReopenWithHydration = async (postItem) => {
    const alreadyHydrated = Boolean(
      postItem?._hydrated ||
      (postItem?.description && (postItem?.points?.length || postItem?.keyPoints?.length))
    );
    if (!postItem?.contentId || alreadyHydrated) {
      onReopenPost?.(postItem);
      return;
    }

    try {
      const detail = await backendApi.getContentDetailV2(postItem.contentId);
      const versions = Array.isArray(detail?.versions) ? detail.versions : [];
      const matchedVersion =
        versions.find((v) => postItem.currentVersionId && v.version_id === postItem.currentVersionId) ||
        versions.find((v) => v.version_number === detail?.current_version_number) ||
        versions[versions.length - 1] ||
        null;

      const points = Array.isArray(matchedVersion?.points) ? matchedVersion.points : (postItem.points || []);
      const hydratedPost = {
        ...postItem,
        posterId: postItem.posterId || postItem.savedPosterId || postItem.id,
        contentId: detail?.content_id || postItem.contentId,
        currentVersionNumber: matchedVersion?.version_number || detail?.current_version_number || postItem.currentVersionNumber,
        currentVersionId: matchedVersion?.version_id || postItem.currentVersionId,
        reviewStatus: detail?.review_status || postItem.reviewStatus,
        category: detail?.category || postItem.category,
        styleId: detail?.template_id || postItem.styleId,
        formatId: detail?.format_id || postItem.formatId,
        headline: matchedVersion?.headline || postItem.headline || detail?.topic || '',
        subheadline: matchedVersion?.subheadline || postItem.subheadline || '',
        description: matchedVersion?.description || postItem.description || '',
        points,
        keyPoints: points,
        deliverables: points,
        cta: matchedVersion?.cta || postItem.cta || '',
        secondaryMessage: matchedVersion?.secondary_message || postItem.secondaryMessage || '',
        caption: matchedVersion?.linkedin_caption || postItem.caption || '',
        hashtags: Array.isArray(matchedVersion?.hashtags) ? matchedVersion.hashtags : (postItem.hashtags || []),
        versions,
        reviews: Array.isArray(detail?.reviews) ? detail.reviews : (postItem.reviews || []),
        _hydrated: true,
      };
      onReopenPost?.(hydratedPost);
    } catch (err) {
      console.warn('Failed to hydrate v2 content before reopen, falling back to card data:', err);
      onReopenPost?.(postItem);
    }
  };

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

      {/* Search & Filter Bar if posts exist */}
      {posts.length > 0 && (
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved posts by headline, topic, or keyword..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 shadow-sm"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            data-testid="myposts-platform-filter"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Platforms</option>
            {availablePlatforms.map((plat) => (
              <option key={plat} value={plat}>{plat}</option>
            ))}
          </select>
          {availableBatches.length > 0 && (
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              data-testid="myposts-batch-filter"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm"
            >
              <option value="ALL">All Batches</option>
              {availableBatches.map((bid) => (
                <option key={bid} value={bid}>Batch {String(bid).slice(0, 8)}…</option>
              ))}
            </select>
          )}
          <select
            value={publishStatusFilter}
            onChange={(e) => setPublishStatusFilter(e.target.value)}
            data-testid="myposts-status-filter"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Statuses</option>
            {availablePubStatuses.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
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
              onEdit={handleReopenWithHydration}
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
