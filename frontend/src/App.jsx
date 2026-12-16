import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, Layers, CheckCircle2, AlertCircle } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Toast from './components/Toast';
import CreatePost from './pages/CreatePost';
import BulkGenerator from './pages/BulkGenerator';
import AutoPosting from './pages/AutoPosting';
import MyPosts from './pages/MyPosts';
import BrandSettings from './pages/BrandSettings';
import Settings from './pages/Settings';
import ErrorBoundary from './components/ErrorBoundary';
import { storageService, DEFAULT_BRAND, DEFAULT_SETTINGS } from './services/storageService';
import { backendApi } from './services/backendApi';
import { renderAndPersistBatchItemPoster } from './services/bulkBatchManager';
import { resolveTabFromPathname, getPathForTab } from './utils/routes';

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === 'undefined') return 'create';
    return resolveTabFromPathname(window.location.pathname);
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [brand, setBrand] = useState(DEFAULT_BRAND);
  const [appSettings, setAppSettings] = useState(DEFAULT_SETTINGS);
  const [savedPostsCount, setSavedPostsCount] = useState(0);
  const [toast, setToast] = useState(null);

  // Cross-page state transfers
  const [postToEdit, setPostToEdit] = useState(null);
  const [bulkSeedText, setBulkSeedText] = useState('');
  const [libraryRefreshTrigger, setLibraryRefreshTrigger] = useState(0);
  const [activeBatch, setActiveBatch] = useState(null);
  const renderingItemsRef = useRef(new Set());

  const refreshSavedCount = useCallback(async () => {
    const localPosts = storageService.getSavedPosts();
    const seen = new Set(localPosts.map((p) => p.output_path || p.id).filter(Boolean));
    let count = localPosts.length;
    try {
      const v2Posters = await backendApi.listPostersV2(null, 200);
      for (const vp of v2Posters || []) {
        const key = vp.output_path || vp.poster_id;
        if (key && !seen.has(key)) {
          seen.add(key);
          count += 1;
        }
      }
    } catch {
      // ignore offline fallback
    }
    setSavedPostsCount(count);
    setLibraryRefreshTrigger((prev) => prev + 1);
  }, []);

  // Load initial brand (PostgreSQL canonical + localStorage fallback) and app settings
  useEffect(() => {
    const loadedBrand = storageService.getBrandSettings();
    const loadedSettings = storageService.getAppSettings();

    setBrand(loadedBrand);
    setAppSettings(loadedSettings);
    refreshSavedCount();

    backendApi.getWorkspaceSettingV2('brand').then((res) => {
      const dbBrand = res?.setting_value;
      if (dbBrand && Object.keys(dbBrand).length > 0) {
        const merged = { ...loadedBrand, ...dbBrand };
        setBrand(merged);
        storageService.saveBrandSettings(merged);
      } else if (loadedBrand) {
        backendApi.saveWorkspaceSettingV2('brand', loadedBrand).catch(() => {});
      }
    }).catch(() => {});
  }, [refreshSavedCount]);

  // Restore active backend bulk batch on mount
  const syncActiveBatch = useCallback(async () => {
    const batch = await backendApi.getActiveBulkBatchV2();
    setActiveBatch(batch || null);
    return batch;
  }, []);

  useEffect(() => {
    syncActiveBatch();
  }, [syncActiveBatch]);

  // Poll active backend bulk batch while running or awaiting Canvas PNG persistence
  useEffect(() => {
    if (!activeBatch?.batch_id) return;
    const items = activeBatch.items || [];
    const hasPendingWork =
      activeBatch.status === 'running' ||
      activeBatch.status === 'stopping' ||
      activeBatch.status === 'queued';
    const needsRender = items.some(
      (i) => i.status === 'completed' && i.content_id && !i.poster_id
    );

    if (!hasPendingWork && !needsRender) return;

    const timer = setInterval(async () => {
      try {
        const latest = await backendApi.getBulkBatchDetailV2(activeBatch.batch_id);
        setActiveBatch(latest);
      } catch (err) {
        console.warn('Batch poll warning:', err);
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [activeBatch]);

  // Offscreen Canvas 2D renderer: auto-saves every completed batch item to posters / My Posts
  useEffect(() => {
    const items = activeBatch?.items || [];
    const unrendered = items.filter(
      (i) => i.status === 'completed' && i.content_id && !i.poster_id && !renderingItemsRef.current.has(i.item_id)
    );
    if (unrendered.length === 0) return;

    let cancelled = false;
    (async () => {
      for (const item of unrendered) {
        if (cancelled) break;
        renderingItemsRef.current.add(item.item_id);
        try {
          await renderAndPersistBatchItemPoster(item, brand);
          await refreshSavedCount();
          if (!cancelled && activeBatch?.batch_id) {
            const refreshed = await backendApi.getBulkBatchDetailV2(activeBatch.batch_id);
            setActiveBatch(refreshed);
          }
        } catch (err) {
          console.warn(`Auto-render failed for ${item.keyword_id}:`, err);
        } finally {
          renderingItemsRef.current.delete(item.item_id);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeBatch, brand, refreshSavedCount]);

  // Sync URL on mount ('/' -> '/create') and browser back/forward (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === '/' || window.location.pathname === '') {
      const search = window.location.search || '';
      window.history.replaceState({ tab: 'create' }, '', `${getPathForTab('create')}${search}`);
    }
    const handlePopState = () => {
      setActiveTab(resolveTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = useCallback((tabId, { replace = false } = {}) => {
    const targetPath = getPathForTab(tabId);
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({ tab: tabId }, '', targetPath);
      } else {
        window.history.pushState({ tab: tabId }, '', targetPath);
      }
    }
    setActiveTab(tabId);
  }, []);

  const handleShowToast = (toastObj) => {
    setToast(toastObj);
    refreshSavedCount();
  };

  // Switch to CreatePost with a specific post to edit
  const handleReopenInEditor = (post) => {
    setPostToEdit(post);
    navigateToTab('create');
  };

  // Switch from Single to Bulk with seeded text
  const handleNavigateToBulk = (seedText) => {
    setBulkSeedText(seedText);
    navigateToTab('bulk');
  };

  // Tab Titles
  const tabTitles = {
    create: 'Create Post',
    bulk: 'Bulk Generator',
    autopost: 'Social Accounts & Auto-Posting',
    posts: 'My Posts',
    brand: 'Brand Settings',
    settings: 'Settings',
    not_found: 'Page Not Found'
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'create') setPostToEdit(null);
          navigateToTab(tab);
        }}
        brand={brand}
        savedPostsCount={savedPostsCount}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Main Content Area */}
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        <Header
          onMenuClick={() => setIsMobileOpen(true)}
          currentTabTitle={tabTitles[activeTab]}
          brand={brand}
          isOllamaEnabled={appSettings.ollamaEnabled}
        />

        {activeBatch && activeBatch.is_active && (
          <div className="px-4 sm:px-6 lg:px-8 pt-3 max-w-7xl w-full mx-auto">
            <button
              type="button"
              data-testid="global-batch-indicator"
              onClick={() => navigateToTab('bulk')}
              className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white border border-blue-200/80 shadow-xs hover:border-blue-400 transition-colors text-left"
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800">
                {activeBatch.status === 'running' ? (
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                ) : activeBatch.failed_rows > 0 ? (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Batch: <strong className="text-slate-900">{activeBatch.source_filename}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                {activeBatch.status === 'stopping' ? (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                    Stopping...
                  </span>
                ) : activeBatch.status === 'stopped' ? (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                    Stopped
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                    Pending: {Math.max(0, (activeBatch.total_rows || 0) - (activeBatch.completed_rows || 0) - (activeBatch.failed_rows || 0))}/{activeBatch.total_rows || 0}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                  Completed: {activeBatch.completed_rows || 0}/{activeBatch.total_rows || 0}
                </span>
                <span className={`px-2 py-0.5 rounded-md ${(activeBatch.failed_rows || 0) > 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                  Failed: {activeBatch.failed_rows || 0}
                </span>
                <span className="text-blue-600 underline">Open Batch →</span>
              </div>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            <div className={activeTab === 'create' ? '' : 'hidden'}>
              <CreatePost
                brand={brand}
                appSettings={appSettings}
                onShowToast={handleShowToast}
                onNavigateToBulk={handleNavigateToBulk}
                initialPostToEdit={postToEdit}
              />
            </div>

            {activeTab === 'bulk' && (
              <BulkGenerator
                brand={brand}
                appSettings={appSettings}
                onShowToast={handleShowToast}
                onOpenInEditor={handleReopenInEditor}
                initialBulkText={bulkSeedText}
                activeBatch={activeBatch}
                onBatchUpdated={setActiveBatch}
                onRefreshSavedCount={refreshSavedCount}
              />
            )}

            {activeTab === 'autopost' && (
              <AutoPosting
                brand={brand}
                onShowToast={handleShowToast}
              />
            )}

            {activeTab === 'posts' && (
              <MyPosts
                onReopenPost={handleReopenInEditor}
                onNavigateToCreate={() => {
                  setPostToEdit(null);
                  navigateToTab('create');
                }}
                onShowToast={handleShowToast}
                refreshTrigger={libraryRefreshTrigger}
              />
            )}

            {activeTab === 'brand' && (
              <BrandSettings
                brand={brand}
                setBrand={setBrand}
                onShowToast={handleShowToast}
              />
            )}

            {activeTab === 'settings' && (
              <Settings
                appSettings={appSettings}
                setAppSettings={setAppSettings}
                onShowToast={handleShowToast}
                onStorageCleared={() => {
                  setBrand(DEFAULT_BRAND);
                  setAppSettings(DEFAULT_SETTINGS);
                  setSavedPostsCount(0);
                }}
              />
            )}

            {activeTab === 'not_found' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-10 text-center max-w-lg mx-auto mt-10">
                <h2 className="text-xl font-display font-bold text-slate-900">Page Not Found</h2>
                <p className="text-sm text-slate-500 mt-2 mb-6">
                  The requested route does not match any PostCraft AI studio section.
                </p>
                <button
                  type="button"
                  onClick={() => navigateToTab('create', { replace: true })}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
                >
                  Go to Create Post
                </button>
              </div>
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
