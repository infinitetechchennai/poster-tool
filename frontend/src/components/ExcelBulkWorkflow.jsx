import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  X,
  Send,
  Edit3,
  Copy,
  Trash2
} from 'lucide-react';
import JSZip from 'jszip';
import { groqService } from '../services/groqService';
import { backendApi } from '../services/backendApi';
import { renderAndPersistBatchItemPoster } from '../services/bulkBatchManager';
import { renderPostToCanvas } from '../services/imageRenderer';
import { selectTopicPhoto } from '../services/topicPhotoSelector';
import { resolveServiceIllustrationUrl } from '../services/renderers/servicesFixedRenderer';
import { resolvePlatformAndSize } from '../utils/designTemplates';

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

export default function ExcelBulkWorkflow({
  brand,
  onShowToast,
  activeBatch = null,
  onBatchUpdated,
  onRefreshSavedCount,
}) {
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
  const activeBatchIdRef = useRef(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [previewImgState, setPreviewImgState] = useState({ loading: false, error: '' });
  const [selectedPublishIds, setSelectedPublishIds] = useState(new Set());
  const [isPublishingBulk, setIsPublishingBulk] = useState(false);
  const [editingReviewItem, setEditingReviewItem] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  const stopRef = useRef(false);
  const fileRef = useRef(null);

  // Sync persistent backend batch into local view whenever returning to /bulk or refreshing
  useEffect(() => {
    if (!activeBatch?.batch_id || !Array.isArray(activeBatch.items) || activeBatch.items.length === 0) {
      return;
    }
    activeBatchIdRef.current = activeBatch.batch_id;
    const restoredRows = activeBatch.items.map((it) => ({
      row_number: it.row_number,
      keyword_id: it.keyword_id,
      original_keyword: it.original_keyword,
      normalized_keyword: it.normalized_keyword,
      keyword_cluster: it.keyword_cluster,
      primary_intent: it.primary_intent,
      secondary_intent: it.secondary_intent,
      platform: it.platform,
      platform_valid: true,
      format_id: it.format_id,
      target_width: it.target_width,
      target_height: it.target_height,
      size_valid: true,
    }));

    setWorkbookMeta((prev) => prev || {
      file: null,
      filename: activeBatch.source_filename,
      sheets: [activeBatch.sheet_name || 'Master Intent'],
      activeSheet: activeBatch.sheet_name || 'Master Intent',
      totalRows: activeBatch.total_rows || restoredRows.length,
      visibleRows: restoredRows.length,
      hiddenRows: 0,
      commercialCount: restoredRows.length,
    });
    setSelectedSheet(activeBatch.sheet_name || 'Master Intent');
    setAllRows(restoredRows);
    setFilterMode('all');
    setRangeStart(1);
    setRangeEnd(restoredRows.length);

    const nextMap = {};
    for (const it of activeBatch.items) {
      const slug = slugifyKeyword(it.original_keyword || it.normalized_keyword || it.keyword_id);
      nextMap[it.keyword_id] = {
        item_id: it.item_id,
        keyword_id: it.keyword_id,
        content_id: it.content_id,
        poster_id: it.poster_id,
        original_keyword: it.original_keyword,
        normalized_keyword: it.normalized_keyword,
        keyword_cluster: it.keyword_cluster,
        platform: it.platform,
        format_id: it.format_id,
        width: it.target_width,
        height: it.target_height,
        dimensions: `${it.target_width} × ${it.target_height}`,
        status: it.status,
        publishing_status: it.publishing_status || 'ready',
        external_post_id: it.external_post_id,
        external_post_url: it.external_post_url,
        category: it.category || '',
        template_id: it.template_id || '',
        model_used: 'groq',
        headline: it.headline || '',
        subheadline: it.subheadline || '',
        description: it.description || '',
        bullet_points: it.bullet_points || [],
        cta: it.cta || '',
        caption: it.linkedin_caption || '',
        hashtags: it.hashtags || [],
        filename: `${it.keyword_id}_${slug}.png`,
        dataUrl: it.output_path || '',
        error: it.error_message || '',
      };
    }
    setResultsMap(nextMap);
    const runningNow = activeBatch.status === 'running' || activeBatch.status === 'stopping' || activeBatch.status === 'queued';
    setIsRunning(runningNow);
    const proc = activeBatch.items.find((i) => i.status === 'processing');
    setCurrentItem(proc || null);
  }, [activeBatch]);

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

      const resolvedSheets = data.sheets || data.available_sheets || ['Master Intent'];
      const resolvedActiveSheet = data.active_sheet || data.sheet_name || resolvedSheets[0] || 'Master Intent';
      const resolvedCommercialCount = data.commercial_filtered_count ?? data.total_rows ?? (data.rows || []).length;

      setWorkbookMeta({
        file,
        filename: data.filename || file.name,
        sheets: resolvedSheets,
        activeSheet: resolvedActiveSheet,
        totalRows: data.total_rows ?? (data.rows || []).length,
        visibleRows: data.visible_rows ?? (data.rows || []).length,
        hiddenRows: data.hidden_rows ?? 0,
        commercialCount: resolvedCommercialCount,
      });
      setSelectedSheet(resolvedActiveSheet);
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
    canvas.width = postPayload.targetWidth || 1080;
    canvas.height = postPayload.targetHeight || 1080;
    await renderPostToCanvas({
      canvas,
      post: postPayload,
      brand: brand || {},
      styleId: postPayload.styleId || 'signature-orange-1080',
      formatId: postPayload.formatId,
    });

    if (
      postPayload.targetWidth &&
      postPayload.targetHeight &&
      (canvas.width !== postPayload.targetWidth || canvas.height !== postPayload.targetHeight)
    ) {
      throw new Error(
        `Rendered canvas dimensions ${canvas.width}×${canvas.height} did not match expected ${postPayload.targetWidth}×${postPayload.targetHeight}.`
      );
    }

    // Verify the canvas actually rendered non-blank pixel content before marking Done
    const ctx = canvas.getContext('2d');
    const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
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
    return { blob, dataUrl, width: canvas.width, height: canvas.height };
  };

  const processSingleRow = async (row) => {
    const platformInfo = resolvePlatformAndSize(row.platform, row.size);
    if (!platformInfo.valid) {
      throw new Error(`Row ${row.row_number} (${row.keyword_id}): ${platformInfo.error}`);
    }

    const keywordInput = row.normalized_keyword || row.original_keyword || row.keyword_cluster;
    const constraints = {
      keyword_context: {
        keyword_id: row.keyword_id,
        original_keyword: row.original_keyword,
        normalized_keyword: row.normalized_keyword,
        keyword_cluster: row.keyword_cluster,
        primary_intent: row.primary_intent || '',
        secondary_intent: row.secondary_intent || '',
        platform: platformInfo.platform,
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
    const validTemplates = new Set(['hiring-master-1080', 'services-fixed-1080', 'signature-orange-1080', 'festival-universal-1080']);
    let styleId = validTemplates.has(d.selected_template_id)
      ? d.selected_template_id
      : (category === 'hiring' ? 'hiring-master-1080' : (category === 'festival' ? 'festival-universal-1080' : 'signature-orange-1080'));
    if (category === 'hiring') styleId = 'hiring-master-1080';
    else if (styleId === 'hiring-master-1080') styleId = 'signature-orange-1080';

    const isFest = styleId === 'festival-universal-1080' || category === 'festival';
    const rawPts = Array.isArray(d.points) ? d.points : (Array.isArray(d.keyPoints) ? d.keyPoints : []);
    const cleanPts = isFest
      ? rawPts.filter(p => !/\b(ai\s+development|software\s+development|our\s+capabilities|free\s+quote|book\s+a\s+demo|consulting)\b/i.test(String(p || ''))).slice(0, 3)
      : rawPts;
    const rawCta = String(d.cta || '').trim();
    const safeCta = isFest && (!rawCta || /\b(quote|demo|schedule|book\s+a\s+call|buy\s+now|pricing|consult|hire|apply\s+now|services)\b/i.test(rawCta))
      ? 'Celebrate With Us'
      : d.cta;

    const postObj = {
      ...d,
      keyword_id: row.keyword_id,
      original_keyword: row.original_keyword,
      normalized_keyword: row.normalized_keyword,
      keyword_cluster: row.keyword_cluster,
      platform: platformInfo.platform,
      topic: row.normalized_keyword || row.original_keyword,
      category,
      styleId,
      formatId: platformInfo.formatId,
      targetWidth: platformInfo.width,
      targetHeight: platformInfo.height,
      cta: safeCta,
      serviceName: isFest ? null : d.serviceName,
      points: cleanPts,
      deliverables: isFest ? [] : cleanPts,
      keyPoints: cleanPts,
    };

    if (styleId === 'services-fixed-1080') {
      postObj.imageUrl = resolveServiceIllustrationUrl({ ...postObj, imageUrl: '' }, keywordInput);
    } else if (styleId === 'festival-universal-1080') {
      const photoMatch = selectTopicPhoto({
        topic: keywordInput,
        category,
        post: postObj,
        previousImageUrl: null
      });
      postObj.photoMatchStatus = photoMatch.matched ? 'matched' : 'unmatched';
      postObj.imageUrl = photoMatch.matched ? photoMatch.url : null;
    } else {
      const photoMatch = selectTopicPhoto({
        topic: keywordInput,
        category,
        post: postObj,
        previousImageUrl: null
      });
      postObj.imageUrl = photoMatch.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
    }

    const { blob, dataUrl, width, height } = await renderPosterBlob(postObj);
    const filename = `${row.keyword_id}_${slugifyKeyword(row.original_keyword || row.normalized_keyword)}.png`;

    let v2ContentId = resultsMap[row.keyword_id]?.content_id || null;
    if (!v2ContentId) {
      try {
        const v2Payload = backendApi.buildContentV2Payload(postObj, {
          source_mode: 'excel_bulk',
          batch_id: activeBatchIdRef.current || null,
          keyword_id: row.keyword_id,
          topic: keywordInput,
          category,
          template_id: styleId,
          platform: platformInfo.platform,
          format_id: platformInfo.formatId,
        });
        const v2Saved = await backendApi.createContentV2(v2Payload);
        v2ContentId = v2Saved?.content_id || null;
      } catch (v2Err) {
        console.warn(`Excel row ${row.keyword_id} v2 persistence skipped:`, v2Err);
      }
    }

    return {
      keyword_id: row.keyword_id,
      content_id: v2ContentId,
      original_keyword: row.original_keyword,
      normalized_keyword: row.normalized_keyword,
      keyword_cluster: row.keyword_cluster,
      platform: platformInfo.platform,
      format_id: platformInfo.formatId,
      width,
      height,
      dimensions: `${width} × ${height}`,
      status: 'completed',
      category,
      template_id: styleId,
      recommended_template_id: d.selected_template_id || styleId,
      template_suitability: d.template_suitability || 'suitable',
      suggested_asset_label: d.suggested_asset_label || category,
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

  const runRows = async (rowsToProcess, { reuseBatch = false } = {}) => {
    if (rowsToProcess.length === 0) {
      onShowToast?.({ type: 'error', message: 'No rows selected for generation.' });
      return;
    }
    stopRef.current = false;
    setIsRunning(true);

    if (!(reuseBatch && activeBatchIdRef.current)) {
      activeBatchIdRef.current = null;
      try {
        const batch = await backendApi.createBulkBatchV2({
          source_filename: workbookMeta?.filename || 'excel_upload.xlsx',
          sheet_name: selectedSheet || 'Master Intent',
          total_rows: selectedRows.length || rowsToProcess.length,
        });
        activeBatchIdRef.current = batch?.batch_id || null;
      } catch (batchErr) {
        console.warn('Could not create v2 bulk batch:', batchErr);
      }
    }

    const mergedResults = { ...resultsMap };

    for (let i = 0; i < rowsToProcess.length; i++) {
      if (stopRef.current) break;
      const row = rowsToProcess[i];
      setCurrentItem(row);

      try {
        const resRecord = await processSingleRow(row);
        mergedResults[row.keyword_id] = resRecord;
        setResultsMap((prev) => ({ ...prev, [row.keyword_id]: resRecord }));
      } catch (err) {
        const failedRecord = {
          keyword_id: row.keyword_id,
          content_id: mergedResults[row.keyword_id]?.content_id || null,
          original_keyword: row.original_keyword,
          normalized_keyword: row.normalized_keyword,
          keyword_cluster: row.keyword_cluster,
          platform: row.platform || '',
          dimensions: '',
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
        };
        mergedResults[row.keyword_id] = failedRecord;
        setResultsMap((prev) => ({
          ...prev,
          [row.keyword_id]: failedRecord
        }));
      }
      // Controlled pacing to reduce Groq 429 rate limits
      if (i < rowsToProcess.length - 1 && !stopRef.current) {
        await new Promise((r) => setTimeout(r, 1400));
      }
    }

    if (activeBatchIdRef.current) {
      try {
        const trackedRows = selectedRows.length > 0
          ? selectedRows.map((r) => mergedResults[r.keyword_id]).filter(Boolean)
          : Object.values(mergedResults);
        const totalCompleted = trackedRows.filter((r) => r.status === 'completed').length;
        const totalFailed = trackedRows.filter((r) => r.status === 'failed').length;
        const finalStatus = totalFailed === 0 ? 'completed' : (totalCompleted === 0 ? 'failed' : 'partial');
        await backendApi.updateBulkBatchV2(activeBatchIdRef.current, {
          completed_rows: totalCompleted,
          failed_rows: totalFailed,
          status: finalStatus,
        });
      } catch (batchUpdErr) {
        console.warn('Could not finalize v2 bulk batch:', batchUpdErr);
      }
    }

    setCurrentItem(null);
    setIsRunning(false);
    onShowToast?.({ type: 'success', message: 'Excel bulk generation batch finished.' });
  };

  const handleStartBatch = async () => {
    const pending = selectedRows.filter((r) => resultsMap[r.keyword_id]?.status !== 'completed');
    if (pending.length === 0) {
      onShowToast?.({ type: 'info', message: 'All selected rows are already completed.' });
      return;
    }
    try {
      const itemsPayload = selectedRows.map((row, idx) => {
        const pInfo = resolvePlatformAndSize(row.platform, row.size);
        if (!pInfo.valid) {
          throw new Error(`Row ${row.row_number} (${row.keyword_id}): ${pInfo.error}`);
        }
        return {
          row_number: row.row_number || idx + 1,
          keyword_id: row.keyword_id,
          original_keyword: row.original_keyword || row.normalized_keyword || row.keyword_id,
          normalized_keyword: row.normalized_keyword || '',
          keyword_cluster: row.keyword_cluster || '',
          primary_intent: row.primary_intent || '',
          secondary_intent: row.secondary_intent || '',
          platform: pInfo.platform,
          format_id: pInfo.formatId,
          target_width: pInfo.width,
          target_height: pInfo.height,
        };
      });

      const started = await backendApi.startBulkBatchV2({
        source_filename: workbookMeta?.filename || 'excel_upload.xlsx',
        sheet_name: selectedSheet || 'Master Intent',
        brand_context: brand || {},
        items: itemsPayload,
      });
      activeBatchIdRef.current = started.batch_id;
      onBatchUpdated?.(started);
      setIsRunning(true);
      onShowToast?.({
        type: 'success',
        message: `Started durable background batch (${itemsPayload.length} keywords). You can navigate freely.`,
      });
    } catch (err) {
      console.warn('Backend batch start failed, falling back to foreground runner:', err);
      runRows(pending);
    }
  };

  const handleStopBatch = async () => {
    stopRef.current = true;
    if (activeBatch?.batch_id) {
      try {
        const stopped = await backendApi.stopBulkBatchV2(activeBatch.batch_id);
        onBatchUpdated?.(stopped);
        setIsRunning(stopped.status === 'stopping' || stopped.status === 'running');
        onShowToast?.({
          type: 'info',
          message: stopped.status === 'stopping'
            ? 'Stopping batch after the current keyword finishes...'
            : 'Batch stopped. Completed posters are preserved.',
        });
      } catch (err) {
        onShowToast?.({ type: 'error', message: err.message || 'Failed to stop batch' });
      }
    } else {
      setIsRunning(false);
    }
  };

  const handleResumeBatch = async () => {
    if (!activeBatch?.batch_id) return;
    try {
      const resumed = await backendApi.resumeBulkBatchV2(activeBatch.batch_id);
      onBatchUpdated?.(resumed);
      setIsRunning(true);
      onShowToast?.({ type: 'success', message: 'Resumed batch for remaining pending keywords.' });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to resume batch' });
    }
  };

  const handleRetryFailed = async () => {
    if (activeBatch?.batch_id) {
      try {
        const retried = await backendApi.retryFailedBulkBatchV2(activeBatch.batch_id);
        onBatchUpdated?.(retried);
        setIsRunning(true);
        onShowToast?.({ type: 'info', message: 'Retrying failed batch items in background...' });
        return;
      } catch (err) {
        onShowToast?.({ type: 'error', message: err.message || 'Retry failed' });
        return;
      }
    }
    const failedRows = selectedRows.filter((r) => resultsMap[r.keyword_id]?.status === 'failed');
    if (failedRows.length === 0) {
      onShowToast?.({ type: 'info', message: 'No failed rows to retry.' });
      return;
    }
    runRows(failedRows, { reuseBatch: true });
  };

  const handleClearBatch = async () => {
    if (!window.confirm('Clear the active batch workspace and start a new batch? Saved posters remain in My Posts.')) {
      return;
    }
    if (activeBatch?.batch_id) {
      try {
        await backendApi.clearActiveBulkBatchV2(activeBatch.batch_id);
      } catch (err) {
        console.warn('Clear batch warning:', err);
      }
    }
    activeBatchIdRef.current = null;
    onBatchUpdated?.(null);
    setWorkbookMeta(null);
    setAllRows([]);
    setResultsMap({});
    setSelectedPublishIds(new Set());
    setIsRunning(false);
    setCurrentItem(null);
  };

  const handlePublishSingleItem = async (item) => {
    if (!item?.item_id) return;
    if (!window.confirm(`Publish "${item.headline || item.original_keyword}" to ${item.platform}?`)) return;
    try {
      const res = await backendApi.publishBatchItem(item.item_id, item.publishing_status === 'failed');
      if (activeBatch?.batch_id) {
        onBatchUpdated?.(await backendApi.getBulkBatchDetailV2(activeBatch.batch_id));
      }
      onRefreshSavedCount?.();
      if (res.publishing_status === 'published') {
        onShowToast?.({ type: 'success', message: `Published ${item.keyword_id} to ${item.platform}!` });
      } else {
        onShowToast?.({ type: 'error', message: res.error_message || `Publishing to ${item.platform} failed.` });
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Publish request failed.' });
    }
  };

  const handleBulkPublish = async (onlySelected = false) => {
    if (!activeBatch?.batch_id) return;
    const readyItems = (activeBatch.items || []).filter(
      (i) => i.status === 'completed' && i.poster_id && i.publishing_status !== 'published'
    );
    const targets = onlySelected
      ? readyItems.filter((i) => selectedPublishIds.has(i.item_id))
      : readyItems;

    if (targets.length === 0) {
      onShowToast?.({ type: 'info', message: 'No unpublished ready posters selected.' });
      return;
    }
    if (!window.confirm(`Publish ${targets.length} poster(s) to their assigned social platforms now?`)) return;

    setIsPublishingBulk(true);
    try {
      const res = await backendApi.publishBatchItems(
        activeBatch.batch_id,
        targets.map((t) => t.item_id)
      );
      onBatchUpdated?.(await backendApi.getBulkBatchDetailV2(activeBatch.batch_id));
      onRefreshSavedCount?.();
      const okCount = (res.results || []).filter((r) => r.publishing_status === 'published' && !r.skipped).length;
      const failCount = (res.results || []).filter((r) => r.publishing_status === 'failed').length;
      onShowToast?.({
        type: failCount > 0 ? 'error' : 'success',
        message: `Published: ${okCount}, Failed: ${failCount}.`,
      });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Bulk publishing failed.' });
    } finally {
      setIsPublishingBulk(false);
    }
  };

  const handleSaveEditedReviewItem = async () => {
    if (!editingReviewItem?.content_id) return;
    setEditSaving(true);
    try {
      await backendApi.appendContentVersionV2(editingReviewItem.content_id, {
        origin: 'human_edited',
        headline: editingReviewItem.headline,
        subheadline: editingReviewItem.subheadline || '',
        description: editingReviewItem.description || '',
        bullet_points: editingReviewItem.bullet_points || [],
        cta: editingReviewItem.cta || '',
        linkedin_caption: editingReviewItem.caption || '',
        hashtags: editingReviewItem.hashtags || [],
        change_summary: 'Edited in Bulk Review interface',
      });
      const updatedBatch = activeBatch?.batch_id
        ? await backendApi.getBulkBatchDetailV2(activeBatch.batch_id)
        : null;
      const refreshedItem = updatedBatch?.items?.find((i) => i.item_id === editingReviewItem.item_id);
      if (refreshedItem) {
        await renderAndPersistBatchItemPoster(refreshedItem, brand);
      }
      if (activeBatch?.batch_id) {
        onBatchUpdated?.(await backendApi.getBulkBatchDetailV2(activeBatch.batch_id));
      }
      onRefreshSavedCount?.();
      setEditingReviewItem(null);
      onShowToast?.({ type: 'success', message: 'Saved new content version and updated poster!' });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to save edits.' });
    } finally {
      setEditSaving(false);
    }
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
      'Platform',
      'Dimensions',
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
      const platInfo = resolvePlatformAndSize(row.platform, row.size);
      const dims = rec?.dimensions || (platInfo.valid ? `${platInfo.width} × ${platInfo.height}` : '');
      lines.push([
        row.keyword_id,
        row.original_keyword,
        row.normalized_keyword,
        row.keyword_cluster,
        rec?.platform || platInfo.platform || row.platform || '',
        dims,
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
              Reads <code>Keyword ID</code>, <code>Original Keyword</code>, <code>Normalized Keyword</code>, <code>Keyword Cluster</code>, and <code>Platform</code> without modifying the source workbook.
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
                activeBatch?.batch_id && activeBatch.status === 'stopped' && (activeBatch.items || []).some((i) => i.status === 'pending' || i.status === 'processing') ? (
                  <button
                    type="button"
                    onClick={handleResumeBatch}
                    data-testid="excel-resume-btn"
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume Batch ({(activeBatch.items || []).filter((i) => i.status === 'pending').length} left)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartBatch}
                    data-testid="excel-start-btn"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Generate {selectedRows.length} Posters</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={handleStopBatch}
                  disabled={activeBatch?.status === 'stopping'}
                  data-testid="excel-stop-btn"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>{activeBatch?.status === 'stopping' ? 'Stopping...' : 'Stop Batch'}</span>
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

              {(activeBatch?.is_active || allRows.length > 0) && (
                <button
                  type="button"
                  onClick={handleClearBatch}
                  data-testid="excel-clear-batch-btn"
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-600 text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>New / Clear Batch</span>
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
          {(isRunning || activeBatch?.status === 'stopped' || completedList.length > 0 || failedList.length > 0) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-800">
                    Completed: <span className="text-teal-700">{completedList.length}</span> / {selectedRows.length} | Failed: <span className="text-rose-600">{failedList.length}</span>
                  </span>
                  {activeBatch?.status && (
                    <span
                      data-testid="excel-batch-status-badge"
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        activeBatch.status === 'stopped' || activeBatch.status === 'stopping'
                          ? 'bg-amber-100 text-amber-800'
                          : activeBatch.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : activeBatch.status === 'failed'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {activeBatch.status}
                    </span>
                  )}
                </div>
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

          {/* Platform / Size validation warning */}
          {selectedRows.some((r) => !resolvePlatformAndSize(r.platform, r.size).valid) && (
            <div
              data-testid="excel-platform-warning"
              className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1"
            >
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Missing or invalid Platform / Size detected in selected rows (these rows will be reported as failed):</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {selectedRows
                  .filter((r) => !resolvePlatformAndSize(r.platform, r.size).valid)
                  .slice(0, 10)
                  .map((r) => (
                    <li key={`${r.keyword_id}-${r.row_number}`}>
                      Row {r.row_number} (<code>{r.keyword_id}</code>): {resolvePlatformAndSize(r.platform, r.size).error}
                    </li>
                  ))}
              </ul>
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
                  <th className="p-2.5 font-bold">Platform</th>
                  <th className="p-2.5 font-bold">Template / Headline</th>
                  <th className="p-2.5 font-bold">Status</th>
                  <th className="p-2.5 w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.slice(Math.max(0, (Number(rangeStart) || 1) - 1), Math.min(filteredRows.length, Number(rangeEnd) || filteredRows.length)).slice(0, 150).map((r) => {
                  const rec = resultsMap[r.keyword_id];
                  const isChecked = !excludedIds.has(r.keyword_id);
                  const platInfo = resolvePlatformAndSize(r.platform, r.size);
                  return (
                    <tr key={`${r.keyword_id}-${r.row_number}`} className="hover:bg-slate-50/70">
                      <td className="p-2.5">
                        <input type="checkbox" checked={isChecked} onChange={() => toggleRow(r.keyword_id)} />
                      </td>
                      <td className="p-2.5 font-mono font-bold text-slate-700">{r.keyword_id}</td>
                      <td className="p-2.5 text-slate-900 font-medium">{r.original_keyword}</td>
                      <td className="p-2.5 text-slate-500">{r.keyword_cluster}</td>
                      <td className="p-2.5">
                        {platInfo.valid ? (
                          <div>
                            <span className="font-semibold text-slate-800 block">{platInfo.platform}</span>
                            <span className="text-[10px] text-slate-500">
                              {platInfo.width} × {platInfo.height}
                              {r.size ? ` (${r.size})` : ' (Default)'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-rose-600 font-semibold text-[11px]" title={platInfo.error}>
                            {!r.platform ? 'Missing Platform' : (platInfo.sizeValid === false ? `Invalid Size: ${r.size}` : `Invalid: ${r.platform}`)}
                          </span>
                        )}
                      </td>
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
                        {rec?.status === 'processing' && (
                          <span className="inline-flex items-center gap-1 text-blue-600 font-bold"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing</span>
                        )}
                        {rec?.status === 'failed' && (
                          <span className="inline-flex items-center gap-1 text-rose-600 font-bold" title={rec.error}><AlertCircle className="w-3.5 h-3.5" /> Failed</span>
                        )}
                        {(!rec || rec.status === 'pending') && <span className="text-slate-400">Pending</span>}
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

      {/* Phase 5 & 6: Bulk Poster Review & Multi-Platform Publishing Cards */}
      {activeBatch?.items?.some((it) => it.status === 'completed') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Bulk Poster Review &amp; Multi-Platform Publishing
              </h3>
              <p className="text-xs text-slate-500">
                Review headlines, captions, and hashtags, edit before publishing, and publish each poster to its assigned platform.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const ready = activeBatch.items.filter((i) => i.status === 'completed' && i.poster_id && i.publishing_status !== 'published');
                  setSelectedPublishIds(new Set(ready.map((i) => i.item_id)));
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Select All Ready
              </button>
              <button
                type="button"
                disabled={isPublishingBulk || selectedPublishIds.size === 0}
                onClick={() => handleBulkPublish(true)}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish Selected ({selectedPublishIds.size})</span>
              </button>
              <button
                type="button"
                disabled={isPublishingBulk}
                onClick={() => handleBulkPublish(false)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish All</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeBatch.items.filter((it) => it.status === 'completed').map((it) => {
              const isChecked = selectedPublishIds.has(it.item_id);
              const pubStatus = it.publishing_status || 'ready';
              return (
                <div
                  key={it.item_id}
                  data-testid={`bulk-review-card-${it.keyword_id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={!it.poster_id || pubStatus === 'published'}
                        onChange={() => {
                          const next = new Set(selectedPublishIds);
                          if (next.has(it.item_id)) next.delete(it.item_id);
                          else next.add(it.item_id);
                          setSelectedPublishIds(next);
                        }}
                      />
                      <span className="font-mono text-slate-600">{it.keyword_id}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">{it.platform}</span>
                    </label>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      pubStatus === 'published' ? 'bg-emerald-100 text-emerald-700' :
                      pubStatus === 'failed' ? 'bg-rose-100 text-rose-700' :
                      pubStatus === 'publishing' ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-200 text-slate-700'
                    }`}>
                      {pubStatus}
                    </span>
                  </div>

                  <div className="aspect-square bg-white rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
                    {it.output_path ? (
                      <img src={it.output_path} alt={it.headline || it.original_keyword} className="w-full h-full object-contain" />
                    ) : (
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Rendering poster...</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] text-slate-500">Keyword: <strong className="text-slate-700">{it.original_keyword}</strong> ({it.target_width}×{it.target_height})</div>
                    <div className="font-bold text-slate-900 line-clamp-2">{it.headline}</div>
                    <p className="text-slate-600 line-clamp-3">{it.linkedin_caption || it.description}</p>
                    {it.hashtags?.length > 0 && (
                      <div className="text-[11px] text-blue-600 truncate">
                        {it.hashtags.map((h) => (String(h).startsWith('#') ? h : `#${h}`)).join(' ')}
                      </div>
                    )}
                    {it.cta && <div className="text-[11px] font-semibold text-slate-700">CTA: {it.cta}</div>}
                    {it.error_message && <div className="text-[11px] text-rose-600">{it.error_message}</div>}
                  </div>

                  <div className="mt-auto pt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                    {it.output_path && (
                      <button
                        type="button"
                        onClick={() => openPreviewModal({ ...it, dataUrl: it.output_path, filename: `${it.keyword_id}.png` })}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> Preview
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingReviewItem({
                        item_id: it.item_id,
                        content_id: it.content_id,
                        keyword_id: it.keyword_id,
                        headline: it.headline || '',
                        subheadline: it.subheadline || '',
                        description: it.description || '',
                        bullet_points: it.bullet_points || [],
                        cta: it.cta || '',
                        caption: it.linkedin_caption || '',
                        hashtags: it.hashtags || [],
                      })}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const text = `${it.linkedin_caption || it.description || ''}\n\n${(it.hashtags || []).map((h) => (String(h).startsWith('#') ? h : `#${h}`)).join(' ')}`.trim();
                        navigator.clipboard?.writeText(text);
                        onShowToast?.({ type: 'success', message: `Copied caption for ${it.keyword_id}` });
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                    {it.output_path && (
                      <a
                        href={it.output_path}
                        download={`${it.keyword_id}.png`}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> PNG
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={!it.poster_id || pubStatus === 'published' || pubStatus === 'publishing'}
                      onClick={() => handlePublishSingleItem(it)}
                      className="ml-auto px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <Send className="w-3 h-3" /> {pubStatus === 'failed' ? 'Retry Publish' : `Publish to ${it.platform}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Edit Review Content Modal */}
      {editingReviewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">Edit Content — {editingReviewItem.keyword_id}</h4>
              <button type="button" onClick={() => setEditingReviewItem(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-700">
                Headline
                <input
                  type="text"
                  value={editingReviewItem.headline}
                  onChange={(e) => setEditingReviewItem((prev) => ({ ...prev, headline: e.target.value }))}
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                Description
                <textarea
                  rows={2}
                  value={editingReviewItem.description}
                  onChange={(e) => setEditingReviewItem((prev) => ({ ...prev, description: e.target.value }))}
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                CTA
                <input
                  type="text"
                  value={editingReviewItem.cta}
                  onChange={(e) => setEditingReviewItem((prev) => ({ ...prev, cta: e.target.value }))}
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                Social Caption
                <textarea
                  rows={4}
                  value={editingReviewItem.caption}
                  onChange={(e) => setEditingReviewItem((prev) => ({ ...prev, caption: e.target.value }))}
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                Hashtags (comma separated)
                <input
                  type="text"
                  value={(editingReviewItem.hashtags || []).join(', ')}
                  onChange={(e) => setEditingReviewItem((prev) => ({
                    ...prev,
                    hashtags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  }))}
                  className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingReviewItem(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
              <button
                type="button"
                disabled={editSaving}
                onClick={handleSaveEditedReviewItem}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {editSaving ? 'Saving...' : 'Save New Version'}
              </button>
            </div>
          </div>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" data-testid="excel-preview-modal">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900">
                {previewItem.keyword_id}: {previewItem.original_keyword}
                {previewItem.platform && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-semibold">
                    {previewItem.platform} ({previewItem.width} × {previewItem.height} px)
                  </span>
                )}
              </div>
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
                  className="max-w-full max-h-[65vh] object-contain rounded-xl"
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

