import React, { useState, useMemo, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Play,
  Square,
  RotateCcw,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Filter,
  Archive,
  Eye,
  X
} from 'lucide-react';
import JSZip from 'jszip';
import { groqService } from '../services/groqService';
import { renderPostToCanvas } from '../services/imageRenderer';
import { selectTopicPhoto } from '../services/topicPhotoSelector';
import { resolveServiceIllustrationUrl } from '../services/renderers/servicesFixedRenderer';

function slugifyKeyword(text) {
  return String(text || 'poster')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'poster';
}

function escapeCsv(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function ExcelBulkWorkflow({ brand, onShowToast }) {
  const [workbookMeta, setWorkbookMeta] = useState(null);
  const [allRows, setAllRows] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('Master Intent');
  const [filterMode, setFilterMode] = useState('filtered'); // 'filtered' | 'all' | 'excel_visible'
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState('ALL');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(487);
  const [excludedIds, setExcludedIds] = useState(new Set());

  const [isParsing, setIsParsing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [resultsMap, setResultsMap] = useState({}); // keyed by keyword_id
  const [previewItem, setPreviewItem] = useState(null);
  const [previewImgState, setPreviewImgState] = useState({ loading: false, error: '' });

  const stopRef = useRef(false);
  const fileRef = useRef(null);

  const handleUploadExcel = async (file, overrideSheet = null) => {
    if (!file) return;
    setIsParsing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (overrideSheet || selectedSheet) {
        formData.append('sheet_name', overrideSheet || selectedSheet);
      }
      const res = await fetch('/api/excel/parse-keywords', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.detail || 'Failed to parse Excel file');
      }

      setWorkbookMeta({
        file,
        filename: data.filename,
        sheets: data.sheets,
        activeSheet: data.active_sheet,
        totalRows: data.total_rows,
        visibleRows: data.visible_rows,
        hiddenRows: data.hidden_rows,
        commercialCount: data.commercial_filtered_count,
      });
      setSelectedSheet(data.active_sheet);
      setAllRows(data.rows || []);
      setResultsMap({});
      setExcludedIds(new Set());

      // Default to Excel-visible rows if hidden rows exist; otherwise commercial/transactional filtered rows (487)
      const defaultMode = data.hidden_rows > 0
        ? 'excel_visible'
        : (data.commercial_filtered_count > 0 && data.commercial_filtered_count < data.total_rows ? 'filtered' : 'all');
      setFilterMode(defaultMode);

      const defaultCount = defaultMode === 'excel_visible'
        ? data.visible_rows
        : (defaultMode === 'filtered' ? data.commercial_filtered_count : data.total_rows);
      setRangeStart(1);
      setRangeEnd(defaultCount || 1);

      onShowToast?.({
        type: 'success',
        message: `Loaded ${data.total_rows} rows from "${data.active_sheet}" (${defaultCount} in active filter).`
      });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Excel parse failed' });
    } finally {
      setIsParsing(false);
    }
  };

  const clusters = useMemo(() => {
    const set = new Set(allRows.map(r => r.keyword_cluster).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [allRows]);

  const filteredRows = useMemo(() => {
    return allRows.filter((r) => {
      if (filterMode === 'excel_visible' && !r.excel_visible) return false;
      if (filterMode === 'filtered' && !r.is_commercial_filtered) return false;
      if (clusterFilter !== 'ALL' && r.keyword_cluster !== clusterFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.keyword_id} ${r.original_keyword} ${r.normalized_keyword} ${r.keyword_cluster}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, filterMode, clusterFilter, searchQuery]);

  const selectedRows = useMemo(() => {
    const startIdx = Math.max(0, (Number(rangeStart) || 1) - 1);
    const endIdx = Math.min(filteredRows.length, Number(rangeEnd) || filteredRows.length);
    return filteredRows
      .slice(startIdx, Math.max(startIdx, endIdx))
      .filter((r) => !excludedIds.has(r.keyword_id));
  }, [filteredRows, rangeStart, rangeEnd, excludedIds]);

  const toggleRow = (kwId) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(kwId)) next.delete(kwId);
      else next.add(kwId);
      return next;
    });
  };

  const renderPosterBlob = async (postPayload) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    await renderPostToCanvas({
      canvas,
      post: postPayload,
      brand: brand || {},
      styleId: postPayload.styleId || 'signature-orange-1080',
      formatId: postPayload.formatId || 'instagram-square',
    });

    // Verify the canvas actually rendered non-blank pixel content before marking Done
    const ctx = canvas.getContext('2d');
    const sample = ctx.getImageData(0, 0, 1080, 1080).data;
    let nonBlankPixels = 0;
    for (let i = 0; i < sample.length; i += 400) {
      const r = sample[i], g = sample[i + 1], b = sample[i + 2], a = sample[i + 3];
      if (a > 0 && (r < 250 || g < 250 || b < 250)) {
        nonBlankPixels++;
      }
    }
    if (nonBlankPixels < 15) {
      throw new Error('Rendered canvas appears blank — aborted marking row as Done.');
    }

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob || blob.size < 5000 || !dataUrl.startsWith('data:image/png')) {
      throw new Error('Failed to export valid PNG data from rendered canvas.');
    }
    return { blob, dataUrl };
  };

  const processSingleRow = async (row) => {
    const keywordInput = row.normalized_keyword || row.original_keyword || row.keyword_cluster;
    const constraints = {
      keyword_context: {
        keyword_id: row.keyword_id,
        original_keyword: row.original_keyword,
        normalized_keyword: row.normalized_keyword,
        keyword_cluster: row.keyword_cluster,
      }
    };

    const groqRes = await groqService.generatePostAndImagePrompt(
      keywordInput,
      brand || {},
      false,
      null,
      constraints,
      'auto',
      null
    );

    if (!groqRes?.success || !groqRes?.data) {
      throw new Error(groqRes?.error || 'Groq API generation failed');
    }

    const d = groqRes.data;
    const category = d.detected_category || d.category || 'services';
    const validTemplates = new Set(['hiring-master-1080', 'services-fixed-1080', 'signature-orange-1080']);
    let styleId = validTemplates.has(d.selected_template_id)
      ? d.selected_template_id
      : (category === 'hiring' ? 'hiring-master-1080' : 'signature-orange-1080');
    if (category === 'hiring') styleId = 'hiring-master-1080';
    else if (styleId === 'hiring-master-1080') styleId = 'signature-orange-1080';

    const postObj = {
      ...d,
      keyword_id: row.keyword_id,
      original_keyword: row.original_keyword,
      normalized_keyword: row.normalized_keyword,
      keyword_cluster: row.keyword_cluster,
      topic: row.normalized_keyword || row.original_keyword,
      category,
      styleId,
      formatId: 'instagram-square',
      points: Array.isArray(d.points) ? d.points : (Array.isArray(d.keyPoints) ? d.keyPoints : []),
      deliverables: Array.isArray(d.points) ? d.points : (Array.isArray(d.keyPoints) ? d.keyPoints : []),
      keyPoints: Array.isArray(d.points) ? d.points : (Array.isArray(d.keyPoints) ? d.keyPoints : []),
    };

    if (styleId === 'services-fixed-1080') {
      postObj.imageUrl = resolveServiceIllustrationUrl({ ...postObj, imageUrl: '' }, keywordInput);
    } else {
      const photoMatch = selectTopicPhoto({
        topic: keywordInput,
        category,
        post: postObj,
        previousImageUrl: null
      });
      postObj.imageUrl = photoMatch.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
    }

    const { blob, dataUrl } = await renderPosterBlob(postObj);
    const filename = `${row.keyword_id}_${slugifyKeyword(row.original_keyword || row.normalized_keyword)}.png`;

    return {
      keyword_id: row.keyword_id,
      original_keyword: row.original_keyword,
      normalized_keyword: row.normalized_keyword,
      keyword_cluster: row.keyword_cluster,
      status: 'completed',
      category,
      template_id: styleId,
      recommended_template_id: d.selected_template_id || styleId,
      template_selection_reason: d.selection_reason || d.template_selection_reason || '',
      search_intent: d.search_intent || d.topic_intent || '',
      marketing_objective: d.marketing_objective || d.content_purpose || '',
      renderer_used: styleId,
      model_used: groqRes.model_used || d.model_used || 'groq',
      headline: postObj.headline || '',
      cta: postObj.cta || '',
      caption: postObj.caption || '',
      filename,
      blob,
      dataUrl,
      error: ''
    };
  };

  const runRows = async (rowsToProcess) => {
    if (rowsToProcess.length === 0) {
      onShowToast?.({ type: 'error', message: 'No rows selected for generation.' });
      return;
    }
    stopRef.current = false;
    setIsRunning(true);

    for (let i = 0; i < rowsToProcess.length; i++) {
      if (stopRef.current) break;
      const row = rowsToProcess[i];
      setCurrentItem(row);

      try {
        const resRecord = await processSingleRow(row);
        setResultsMap((prev) => ({ ...prev, [row.keyword_id]: resRecord }));
      } catch (err) {
        setResultsMap((prev) => ({
          ...prev,
          [row.keyword_id]: {
            keyword_id: row.keyword_id,
            original_keyword: row.original_keyword,
            normalized_keyword: row.normalized_keyword,
            keyword_cluster: row.keyword_cluster,
            status: 'failed',
            category: '',
            template_id: '',
            model_used: '',
            headline: '',
            cta: '',
            caption: '',
            filename: '',
            blob: null,
            dataUrl: '',
            error: err.message || 'Generation failed'
          }
        }));
      }
      // Controlled pacing to reduce Groq 429 rate limits
      if (i < rowsToProcess.length - 1 && !stopRef.current) {
        await new Promise((r) => setTimeout(r, 1400));
      }
    }

    setCurrentItem(null);
    setIsRunning(false);
    onShowToast?.({ type: 'success', message: 'Excel bulk generation batch finished.' });
  };

  const handleStartBatch = () => {
    const pending = selectedRows.filter((r) => resultsMap[r.keyword_id]?.status !== 'completed');
    runRows(pending);
  };

  const handleRetryFailed = () => {
    const failedRows = selectedRows.filter((r) => resultsMap[r.keyword_id]?.status === 'failed');
    if (failedRows.length === 0) {
      onShowToast?.({ type: 'info', message: 'No failed rows to retry.' });
      return;
    }
    runRows(failedRows);
  };

  const completedList = useMemo(
    () => Object.values(resultsMap).filter((r) => r.status === 'completed'),
    [resultsMap]
  );
  const failedList = useMemo(
    () => Object.values(resultsMap).filter((r) => r.status === 'failed'),
    [resultsMap]
  );

  const buildCsvContent = () => {
    const headers = [
      'Keyword ID',
      'Original Keyword',
      'Normalized Keyword',
      'Keyword Cluster',
      'Selected Category',
      'Selected Template',
      'Headline',
      'CTA',
      'Model Used',
      'Poster Filename',
      'Status',
      'Error'
    ];
    const lines = [headers.map(escapeCsv).join(',')];
    for (const row of selectedRows) {
      const rec = resultsMap[row.keyword_id];
      lines.push([
        row.keyword_id,
        row.original_keyword,
        row.normalized_keyword,
        row.keyword_cluster,
        rec?.category || '',
        rec?.template_id || '',
        rec?.headline || '',
        rec?.cta || '',
        rec?.model_used || '',
        rec?.filename || '',
        rec?.status || 'pending',
        rec?.error || ''
      ].map(escapeCsv).join(','));
    }
    return lines.join('\n');
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvContent();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `excel_bulk_report_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async () => {
    if (completedList.length === 0) {
      onShowToast?.({ type: 'error', message: 'No completed posters to package yet.' });
      return;
    }
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('posters');
      for (const item of completedList) {
        if (item.blob && item.filename) {
          folder.file(item.filename, item.blob);
        }
      }
      zip.file('excel_bulk_report.csv', buildCsvContent());
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `postcraft_excel_posters_${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast?.({ type: 'success', message: `Downloaded ZIP with ${completedList.length} posters + CSV report!` });
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Upload Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-600" />
              <span>Excel Keyword-to-Poster Bulk Generator</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Reads <code>Keyword ID</code>, <code>Original Keyword</code>, <code>Normalized Keyword</code>, and <code>Keyword Cluster</code> without modifying the source workbook.
            </p>
          </div>
          <label className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-2 shrink-0">
            {isParsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{workbookMeta ? 'Change Excel File' : 'Upload .xlsx Workbook'}</span>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xlsm"
              data-testid="excel-upload-input"
              className="hidden"
              onChange={(e) => handleUploadExcel(e.target.files?.[0])}
            />
          </label>
        </div>

        {workbookMeta && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 block">Worksheet</span>
              <select
                value={selectedSheet}
                onChange={(e) => {
                  setSelectedSheet(e.target.value);
                  handleUploadExcel(workbookMeta.file, e.target.value);
                }}
                className="mt-0.5 w-full font-bold text-slate-900 bg-transparent outline-none"
              >
                {workbookMeta.sheets.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 block">All Rows</span>
              <span className="text-base font-extrabold text-slate-900">{workbookMeta.totalRows}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
              <span className="text-teal-700 block">Filtered Rows</span>
              <span className="text-base font-extrabold text-teal-900">{filteredRows.length}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <span className="text-blue-700 block">Selected to Process</span>
              <span className="text-base font-extrabold text-blue-900">{selectedRows.length}</span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Row Selection & Filtering */}
      {allRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                value={filterMode}
                onChange={(e) => {
                  const m = e.target.value;
                  setFilterMode(m);
                  setRangeStart(1);
                  setRangeEnd(m === 'all' ? workbookMeta.totalRows : (m === 'filtered' ? workbookMeta.commercialCount : workbookMeta.visibleRows));
                }}
                data-testid="excel-filter-mode"
                className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="filtered">Transactional / Commercial Filtered ({workbookMeta?.commercialCount || 0})</option>
                {workbookMeta?.hiddenRows > 0 && (
                  <option value="excel_visible">Excel Visible Rows ({workbookMeta.visibleRows})</option>
                )}
                <option value="all">All Rows ({workbookMeta?.totalRows || 0})</option>
              </select>

              <select
                value={clusterFilter}
                onChange={(e) => setClusterFilter(e.target.value)}
                className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white max-w-[220px]"
              >
                {clusters.map((c) => (
                  <option key={c} value={c}>{c === 'ALL' ? 'All Clusters' : c}</option>
                ))}
              </select>

              <input
                type="text"
                placeholder="Search ID or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 w-48"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold">Range:</span>
              <input
                type="number"
                min={1}
                max={filteredRows.length || 1}
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                data-testid="excel-range-start"
                className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-center font-bold"
              />
              <span>to</span>
              <input
                type="number"
                min={1}
                max={filteredRows.length || 1}
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                data-testid="excel-range-end"
                className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-center font-bold"
              />
            </div>
          </div>

          {/* Action Bar & Progress */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={handleStartBatch}
                  data-testid="excel-start-btn"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Generate {selectedRows.length} Posters</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { stopRef.current = true; }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop Batch</span>
                </button>
              )}

              {failedList.length > 0 && !isRunning && (
                <button
                  type="button"
                  onClick={handleRetryFailed}
                  data-testid="excel-retry-failed-btn"
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Failed ({failedList.length})</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={selectedRows.length === 0}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Report</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={completedList.length === 0 || isZipping}
                data-testid="excel-download-zip-btn"
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                {isZipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                <span>Download ZIP ({completedList.length})</span>
              </button>
            </div>
          </div>

          {/* Live Progress */}
          {(isRunning || completedList.length > 0 || failedList.length > 0) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  Completed: <span className="text-teal-700">{completedList.length}</span> / {selectedRows.length} | Failed: <span className="text-rose-600">{failedList.length}</span>
                </span>
                {currentItem && (
                  <span className="text-blue-700 font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Processing {currentItem.keyword_id}: &ldquo;{currentItem.original_keyword}&rdquo;
                  </span>
                )}
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all"
                  style={{ width: `${selectedRows.length ? Math.round(((completedList.length + failedList.length) / selectedRows.length) * 100) : 0}%` }}
                />
              </div>
            </div>
          )}

          {/* Table Preview */}
          <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="p-2.5 w-8"></th>
                  <th className="p-2.5 font-bold">Keyword ID</th>
                  <th className="p-2.5 font-bold">Original Keyword</th>
                  <th className="p-2.5 font-bold">Cluster</th>
                  <th className="p-2.5 font-bold">Template / Headline</th>
                  <th className="p-2.5 font-bold">Status</th>
                  <th className="p-2.5 w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.slice(Math.max(0, (Number(rangeStart) || 1) - 1), Math.min(filteredRows.length, Number(rangeEnd) || filteredRows.length)).slice(0, 150).map((r) => {
                  const rec = resultsMap[r.keyword_id];
                  const isChecked = !excludedIds.has(r.keyword_id);
                  return (
                    <tr key={`${r.keyword_id}-${r.row_number}`} className="hover:bg-slate-50/70">
                      <td className="p-2.5">
                        <input type="checkbox" checked={isChecked} onChange={() => toggleRow(r.keyword_id)} />
                      </td>
                      <td className="p-2.5 font-mono font-bold text-slate-700">{r.keyword_id}</td>
                      <td className="p-2.5 text-slate-900 font-medium">{r.original_keyword}</td>
                      <td className="p-2.5 text-slate-500">{r.keyword_cluster}</td>
                      <td className="p-2.5">
                        {rec?.headline ? (
                          <div>
                            <span className="font-semibold text-slate-900 block">{rec.headline}</span>
                            <span className="text-[10px] text-slate-500">{rec.category} / {rec.template_id}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-2.5">
                        {rec?.status === 'completed' && (
                          <span className="inline-flex items-center gap-1 text-teal-700 font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> Done</span>
                        )}
                        {rec?.status === 'failed' && (
                          <span className="inline-flex items-center gap-1 text-rose-600 font-bold" title={rec.error}><AlertCircle className="w-3.5 h-3.5" /> Failed</span>
                        )}
                        {!rec && <span className="text-slate-400">Pending</span>}
                      </td>
                      <td className="p-2.5 text-right">
                        {rec?.dataUrl && (
                          <button
                            type="button"
                            data-testid={`excel-preview-btn-${r.keyword_id}`}
                            onClick={() => {
                              setPreviewImgState({ loading: true, error: '' });
                              setPreviewItem(rec);
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
                            title="Preview Poster"
                          >
                            <Eye className="w-3.5 h-3.5" />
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
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" data-testid="excel-preview-modal">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900">{previewItem.keyword_id}: {previewItem.original_keyword}</div>
              <button
                type="button"
                data-testid="excel-preview-close-btn"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative min-h-[260px] bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center overflow-hidden">
              {previewImgState.loading && !previewImgState.error && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 text-xs font-semibold text-slate-500 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading poster preview...</span>
                </div>
              )}
              {previewImgState.error ? (
                <div className="p-6 text-center text-xs text-rose-600 font-semibold flex flex-col items-center gap-2">
                  <AlertCircle className="w-6 h-6" />
                  <span>{previewImgState.error}</span>
                </div>
              ) : (
                <img
                  key={previewItem.keyword_id}
                  src={previewItem.dataUrl}
                  alt={previewItem.filename}
                  data-testid="excel-preview-img"
                  onLoad={() => setPreviewImgState({ loading: false, error: '' })}
                  onError={() => setPreviewImgState({ loading: false, error: 'Failed to load generated poster PNG.' })}
                  className="w-full rounded-xl"
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
              <span className="truncate">{previewItem.filename}</span>
              {previewItem.dataUrl && (
                <a
                  href={previewItem.dataUrl}
                  download={previewItem.filename}
                  data-testid="excel-preview-download-btn"
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

