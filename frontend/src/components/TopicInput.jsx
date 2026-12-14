import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Trash2, Layers, Lightbulb, ArrowRight, CornerDownLeft, Database, Search, Loader2, TrendingUp, Tag } from 'lucide-react';
import { SAMPLE_TOPICS, BULK_SAMPLE_TOPICS } from '../utils/sampleTopics';
import { POST_CATEGORIES, getCategoryById, detectCategoryFromTopic } from '../utils/categories';
import { findMatchingFolder } from '../utils/localAiImages';
import { backendApi } from '../services/backendApi';

export default function TopicInput({
  topic,
  setTopic,
  onGenerateSingle,
  onGenerateBulk,
  isGenerating,
  mode = 'single',
  setMode,
  selectedCategory = 'hiring',
  onSelectCategory,
  selectionMode = 'auto',
  onChangeSelectionMode,
  llmSelection = null,
  onCycleImage,
  currentFolder,
  currentImageIndex = 0,
  totalImages = 0,
  onSelectKeyword,
  formatId = 'instagram-square',
  onChangeFormat
}) {
  const SINGLE_FORMAT_OPTIONS = [
    { id: 'instagram-square', platform: 'Instagram', format: 'Square Feed', dims: '1080 × 1080' },
    { id: 'instagram-portrait', platform: 'Instagram', format: 'Portrait Feed', dims: '1080 × 1350' },
    { id: 'instagram-story', platform: 'Instagram', format: 'Story', dims: '1080 × 1920' },
    { id: 'linkedin-portrait', platform: 'LinkedIn', format: 'Portrait', dims: '1080 × 1350' },
    { id: 'linkedin-landscape', platform: 'LinkedIn', format: 'Landscape', dims: '1200 × 627' },
    { id: 'facebook-portrait', platform: 'Facebook', format: 'Portrait', dims: '1080 × 1350' },
    { id: 'x-landscape', platform: 'X (Twitter)', format: 'Landscape', dims: '1200 × 675' },
  ];
  const activeFormatOption = SINGLE_FORMAT_OPTIONS.find((o) => o.id === formatId) || SINGLE_FORMAT_OPTIONS[0];
  const [activeChipIndex, setActiveChipIndex] = useState(null);
  const [dbClusters, setDbClusters] = useState([]);
  const [activeDbCluster, setActiveDbCluster] = useState('');
  const [dbKeywords, setDbKeywords] = useState([]);
  const [isLoadingKeywords, setIsLoadingKeywords] = useState(false);

  // Search & Autocomplete state (Step 2)
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [totalMatches, setTotalMatches] = useState(0);
  const searchContainerRef = useRef(null);
  const isSelectingFromDropdown = useRef(false);

  // Debounced search across 3,816 keywords when user types
  useEffect(() => {
    if (isSelectingFromDropdown.current) {
      isSelectingFromDropdown.current = false;
      return;
    }

    const query = topic.trim();
    if (!query || query.length < 2 || mode !== 'single') {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await backendApi.getKeywords('', query, 8);
        if (res && res.keywords && res.keywords.length > 0) {
          setSearchResults(res.keywords);
          setTotalMatches(res.total || res.keywords.length);
          setShowDropdown(true);
          setHighlightedIndex(-1);
        } else {
          setSearchResults([]);
          setShowDropdown(false);
        }
      } catch (err) {
        console.warn('Search autocomplete failed:', err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [topic, mode]);

  // Click outside listener to dismiss dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectAutocomplete = (kw) => {
    isSelectingFromDropdown.current = true;
    setTopic(kw.keyword_text);
    setShowDropdown(false);
    setActiveChipIndex(null);
    if (onSelectKeyword) {
      onSelectKeyword(kw);
    }
  };

  // Fetch real clusters on mount
  useEffect(() => {
    let isMounted = true;
    async function loadClusters() {
      try {
        const res = await backendApi.getClusters();
        if (isMounted && res.clusters && res.clusters.length > 0) {
          const clean = res.clusters.filter(c => c.cluster_name && c.cluster_name !== 'Other / Review');
          setDbClusters(clean);
          if (clean.length > 0) {
            setActiveDbCluster(clean[0].cluster_name);
          }
        }
      } catch (err) {
        console.warn('Could not load clusters:', err);
      }
    }
    loadClusters();
    return () => { isMounted = false; };
  }, []);

  // Fetch keywords when activeDbCluster changes
  useEffect(() => {
    let isMounted = true;
    async function loadKeywords() {
      if (!activeDbCluster) return;
      setIsLoadingKeywords(true);
      try {
        const res = await backendApi.getKeywords(activeDbCluster, '', 8);
        if (isMounted && res.keywords) {
          setDbKeywords(res.keywords);
        }
      } catch (err) {
        console.warn('Could not load keywords:', err);
      } finally {
        if (isMounted) setIsLoadingKeywords(false);
      }
    }
    loadKeywords();
    return () => { isMounted = false; };
  }, [activeDbCluster]);

  const activeCat = getCategoryById(selectedCategory);
  const matchedFolder = currentFolder || findMatchingFolder(topic, selectedCategory);

  const handleClear = () => {
    setTopic('');
    setActiveChipIndex(null);
  };

  const handleSelectSample = (sampleText, index, kwObj = null) => {
    setTopic(sampleText);
    setActiveChipIndex(index);
    if (kwObj && onSelectKeyword) {
      onSelectKeyword(kwObj);
    }
  };

  const handleBulkPreset = () => {
    setTopic(BULK_SAMPLE_TOPICS);
  };

  const handleCategoryClick = (catId) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
    }
    setActiveChipIndex(null);
  };

  // Count lines for multiple mode
  const topicLines = topic
    .split('\n')
    .map(t => t.trim())
    .filter(t => t.length > 0);
  const topicCount = topicLines.length;

  // Use category sample topics if available, otherwise fallback to general sample topics
  const currentSamples = (activeCat?.sampleTopics && activeCat.sampleTopics.length > 0)
    ? activeCat.sampleTopics
    : SAMPLE_TOPICS.slice(0, 6).map(s => s.topic);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 sm:p-7 transition-all">
      {/* Mode Selector & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
        <div>
          <label className="block text-base sm:text-lg font-display font-bold text-slate-900">
            What do you want to post about?
          </label>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a category, enter your topic, and PostCraft AI will structure the perfect content & branded graphic.
          </p>
        </div>

        {/* Mode Selector Pill */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl self-start sm:self-auto border border-slate-200/70">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${mode === 'single'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Single Topic
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('multiple');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${mode === 'multiple'
                ? 'bg-white text-purple-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Multiple Topics</span>
          </button>
        </div>
      </div>

      {/* Category Selector Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Post Category
          </span>
          <span className="text-[11px] text-slate-400 font-medium">
            {activeCat.description}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {POST_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/80 hover:border-slate-300'
                  }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Field */}
      <div className="relative">
        {mode === 'single' ? (
          <div className="relative" ref={searchContainerRef}>
            <div className="relative">
              <input
                type="text"
                value={topic}
                onFocus={() => {
                  if (searchResults.length > 0 && topic.trim().length >= 2) {
                    setShowDropdown(true);
                  }
                }}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setActiveChipIndex(null);
                }}
                onKeyDown={(e) => {
                  if (showDropdown && searchResults.length > 0) {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setHighlightedIndex(prev => (prev + 1) % searchResults.length);
                      return;
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setHighlightedIndex(prev => (prev - 1 + searchResults.length) % searchResults.length);
                      return;
                    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
                      e.preventDefault();
                      handleSelectAutocomplete(searchResults[highlightedIndex]);
                      return;
                    } else if (e.key === 'Escape') {
                      setShowDropdown(false);
                      return;
                    }
                  }
                  if (e.key === 'Enter' && !isGenerating && topic.trim()) {
                    e.preventDefault();
                    setShowDropdown(false);
                    onGenerateSingle();
                  }
                }}
                placeholder="Search 3,816 keywords or enter custom topic... e.g. ai development, cloud, app"
                className="w-full pl-11 pr-24 py-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 text-sm sm:text-base focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-xs"
              />

              {/* Left Search Icon / Spinner */}
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                {isSearching ? (
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 text-slate-400" />
                )}
              </div>

              {/* Right Clear Button */}
              {topic && (
                <button
                  type="button"
                  onClick={() => {
                    handleClear();
                    setShowDropdown(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Clear input"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Step 2: Live Database Autocomplete Dropdown */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Dropdown Header */}
                <div className="px-4 py-2 bg-slate-50/90 flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                  <div className="flex items-center gap-1.5 text-blue-700">
                    <Database className="w-3.5 h-3.5" />
                    <span>Database Matches ({totalMatches.toLocaleString()} found)</span>
                  </div>
                  <span className="text-slate-400 font-normal">Use ↑↓ and Enter</span>
                </div>

                {/* Keyword Result Rows */}
                <div className="max-h-72 overflow-y-auto py-1">
                  {searchResults.map((kw, idx) => {
                    const isHighlighted = idx === highlightedIndex;
                    const volumeStr = kw.avg_monthly_searches >= 1000
                      ? `${(kw.avg_monthly_searches / 1000).toFixed(0)}k/mo`
                      : `${kw.avg_monthly_searches}/mo`;

                    return (
                      <div
                        key={kw.keyword_id || idx}
                        onClick={() => handleSelectAutocomplete(kw)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={`px-4 py-2.5 cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                          isHighlighted ? 'bg-blue-50/90 text-blue-950' : 'hover:bg-slate-50/80 text-slate-800'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate capitalize">
                              {kw.keyword_text}
                            </span>
                            {kw.commercial_intent_score >= 4 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                High Intent
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1 font-medium text-slate-500">
                              <Tag className="w-3 h-3 text-slate-400" />
                              {kw.cluster_name || 'General'}
                            </span>
                            {kw.searcher_persona && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-[200px] text-slate-400">
                                  {kw.searcher_persona}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Search Volume Badge */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-mono font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-blue-600" />
                            {volumeStr}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Dropdown Footer */}
                <div className="px-4 py-1.5 bg-slate-50 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Click any result to instantly select & configure poster</span>
                  <kbd className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">Esc to close</kbd>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative">
            <textarea
              rows={5}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={`Enter one topic per line (up to 20 topics):\nAI in Healthcare\nBenefits of Cloud Computing\nImportance of Cybersecurity\nBusiness Process Automation\nFuture of Artificial Intelligence`}
              className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition-all font-mono leading-relaxed"
            />
            <div className="flex items-center justify-between text-xs text-slate-400 mt-1 px-1">
              <span>{topicCount} / 20 topics detected</span>
              <button
                type="button"
                onClick={handleBulkPreset}
                className="text-purple-600 hover:text-purple-700 font-medium transition-colors"
              >
                + Paste 8 Sample Topics
              </button>
            </div>
          </div>
        )}
      </div>

      {/* AI Auto-Selection vs Manual Override Status Bar */}
      {mode === 'single' && (
        <div
          data-testid="llm-selection-banner"
          className="mt-3 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="selection-mode-toggle"
              onClick={() => onChangeSelectionMode?.(selectionMode === 'auto' ? 'manual' : 'auto')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                selectionMode === 'auto'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-amber-100 text-amber-900 border-amber-300'
              }`}
              title="Toggle between Automatic AI Selection and Manual Override"
            >
              {selectionMode === 'auto' ? '✨ Auto AI Selection' : '🔒 Manual Override'}
            </button>
            {llmSelection?.reason ? (
              <span className="text-slate-700">
                <strong className="text-slate-900">
                  {selectionMode === 'auto' ? 'AI Selected:' : 'AI Recommended:'}
                </strong>{' '}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-indigo-700">
                  {llmSelection.category}
                </code>{' '}
                →{' '}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-teal-700">
                  {llmSelection.templateId}
                </code>
                {' — '}
                <span className="text-slate-600">{llmSelection.reason}</span>
              </span>
            ) : (
              <span className="text-slate-500">
                {selectionMode === 'auto'
                  ? 'Groq AI will automatically choose the best category and visual template for your topic.'
                  : 'Manual override active — your selected category and template take precedence.'}
              </span>
            )}
          </div>
          {selectionMode === 'manual' && (
            <button
              type="button"
              data-testid="reset-auto-mode-btn"
              onClick={() => onChangeSelectionMode?.('auto')}
              className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
            >
              Switch back to Auto AI
            </button>
          )}
        </div>
      )}

      {/* Matched Local Images_AI Folder Pill */}
      {mode === 'single' && matchedFolder && matchedFolder.files && matchedFolder.files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 px-3.5 py-2 bg-teal-50/80 border border-teal-200/70 rounded-xl text-xs text-teal-950 transition-all">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 font-bold text-teal-800">
              📸 <span className="font-extrabold">{matchedFolder.label}</span>
            </span>
            <span className="text-[11px] text-teal-700 bg-teal-100/90 px-2 py-0.5 rounded-full font-semibold">
              {matchedFolder.files.length} images
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-teal-800 font-medium">
              Photo {((currentImageIndex ?? 0) % matchedFolder.files.length) + 1} of {matchedFolder.files.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onCycleImage?.(-1)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-100 text-teal-900 border border-teal-200 shadow-xs font-bold transition-all text-xs active:scale-95"
                title="Previous photo in folder"
              >
                ◀ Prev
              </button>
              <button
                type="button"
                onClick={() => onCycleImage?.(1)}
                className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition-all shadow-xs text-xs active:scale-95"
                title="Next photo in folder"
              >
                Next Photo ▶
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Database Keyword Intelligence (Single Mode) */}
      {mode === 'single' && (
        <div className="mt-4 pt-3 border-t border-slate-100">
          {/* Header with DB badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Database className="w-3.5 h-3.5 text-blue-600" />
                <span>Live Commercial Keywords</span>
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                PostgreSQL Engine
              </span>
            </div>

            {/* Quick Cluster Selector */}
            {dbClusters.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 scrollbar-none">
                {dbClusters.slice(0, 5).map((cl) => {
                  const isActive = activeDbCluster === cl.cluster_name;
                  return (
                    <button
                      key={cl.cluster_name}
                      type="button"
                      onClick={() => setActiveDbCluster(cl.cluster_name)}
                      className={`text-[11px] px-2.5 py-0.5 rounded-full whitespace-nowrap transition-all font-medium border ${isActive
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                    >
                      {cl.cluster_name} ({cl.keyword_count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real Commercial Keyword Chips from Database */}
          <div className="flex flex-wrap gap-2">
            {dbKeywords.length > 0 ? (
              dbKeywords.map((kw, idx) => {
                const isSelected = activeChipIndex === idx || topic === kw.keyword_text;
                const formattedVolume = kw.avg_monthly_searches >= 1000 
                  ? `${(kw.avg_monthly_searches / 1000).toFixed(1).replace('.0', '')}k/mo` 
                  : `${kw.avg_monthly_searches}/mo`;
                return (
                  <button
                    key={kw.keyword_id || idx}
                    type="button"
                    onClick={() => handleSelectSample(kw.keyword_text, idx, kw)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 group ${isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold shadow-xs ring-1 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                  >
                    <span>{kw.keyword_text}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-700">
                      {formattedVolume}
                    </span>
                  </button>
                );
              })
            ) : (
              currentSamples.map((sampleText, idx) => {
                const isSelected = activeChipIndex === idx || topic === sampleText;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSample(sampleText, idx)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${isSelected
                        ? 'border-teal-500 bg-teal-50 text-teal-800 font-semibold shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                      }`}
                  >
                    <span>{sampleText}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Platform & Poster Size Selector (Single Topic Only) */}
      {mode === 'single' && typeof onChangeFormat === 'function' && (
        <div
          data-testid="single-format-selector"
          className="mt-4 p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Platform &amp; Poster Size
            </span>
            <span
              data-testid="single-format-selected-badge"
              className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md"
            >
              {activeFormatOption.platform} — {activeFormatOption.format} ({activeFormatOption.dims} px)
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SINGLE_FORMAT_OPTIONS.map((opt) => {
              const isSelected = (formatId || 'instagram-square') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`single-format-${opt.id}`}
                  onClick={() => onChangeFormat(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-left transition-all text-[11px] leading-tight cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold">{opt.platform}</span>
                  <span className={isSelected ? 'text-blue-100' : 'text-slate-500'}> · {opt.format}</span>
                  <span className={`ml-1.5 font-mono text-[10px] ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                    {opt.dims}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {mode === 'single' ? (
          <button
            type="button"
            disabled={!topic.trim() || isGenerating}
            onClick={onGenerateSingle}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-display font-semibold text-sm text-white transition-all shadow-md shadow-blue-500/20 ${!topic.trim() || isGenerating
                ? 'bg-slate-300 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.99]'
              }`}
          >
            <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Generating Content & Image...' : 'Generate Post'}</span>
            <kbd className="hidden sm:inline-block text-[10px] font-mono opacity-80 bg-white/20 px-1.5 py-0.5 rounded">↵ Enter</kbd>
          </button>
        ) : (
          <button
            type="button"
            disabled={topicCount === 0 || isGenerating}
            onClick={onGenerateBulk}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-display font-semibold text-sm text-white transition-all shadow-md shadow-purple-500/20 ${topicCount === 0 || isGenerating
                ? 'bg-slate-300 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-purple-500/30 active:scale-[0.99]'
              }`}
          >
            <Layers className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? `Generating ${topicCount} Posts...` : `Generate All ${topicCount} Posts`}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleClear}
          className="px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium text-sm transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
