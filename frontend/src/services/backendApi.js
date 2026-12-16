/**
 * InfiniteTech AI - Backend API Integration Service
 * Connects the React 19 Frontend with the Python FastAPI Backend on port 8000
 */

export const backendApi = {
  /**
   * Fetch top keyword clusters from PostgreSQL database
   */
  async getClusters() {
    try {
      const res = await fetch('/api/clusters');
      if (!res.ok) throw new Error(`Failed to fetch clusters: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend clusters unavailable:', err);
      return { clusters: [] };
    }
  },

  /**
   * Search and filter commercial keywords from PostgreSQL
   */
  async getKeywords(cluster = '', search = '', limit = 50) {
    try {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (cluster) params.append('cluster', cluster);
      if (search) params.append('search', search);

      const res = await fetch(`/api/keywords?${params.toString()}`);
      if (!res.ok) throw new Error(`Failed to fetch keywords: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend keywords unavailable:', err);
      return { total: 0, keywords: [] };
    }
  },

  /**
   * Retrieve expanded search intents for a keyword
   */
  async getKeywordIntents(keywordId) {
    try {
      const res = await fetch(`/api/keywords/${keywordId}/intents`);
      if (!res.ok) throw new Error(`Failed to fetch intents: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend keyword intents unavailable:', err);
      return { intents: [] };
    }
  },

  /**
   * Triggers live AI image generation via backend Pollinations service (Flux model)
   */
  async generateAiImage(prompt, templateId = 'corporate_minimal', aspectRatio = '4:5') {
    const res = await fetch('/api/pollinations/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        template_id: templateId,
        aspect_ratio: aspectRatio,
        width: 1024,
        height: 1024
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to generate AI image');
    }
    return await res.json();
  },

  /**
   * Saves a canvas poster design and export PNG directly into PostgreSQL
   */
  async savePosterToDb(posterPayload) {
    const res = await fetch('/api/posters/save-canvas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(posterPayload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to save poster to PostgreSQL');
    }
    return await res.json();
  },

  /**
   * Retrieves saved posters directly from PostgreSQL database
   */
  async getSavedPostersFromDb(limit = 50) {
    try {
      const res = await fetch(`/api/posters?limit=${limit}`);
      if (!res.ok) throw new Error(`Failed to load posters: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Could not fetch posters from PostgreSQL:', err);
      return { total: 0, posters: [] };
    }
  },

  /**
   * Deletes a poster record from PostgreSQL
   */
  async deletePosterFromDb(posterId) {
    const res = await fetch(`/api/posters/${posterId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(`Failed to delete poster: ${res.status}`);
    return await res.json();
  },

  /**
   * Triggers deterministic high-res Chrome Headless rendering on the backend
   */
  async renderPosterWithHeadlessChrome(posterPayload) {
    const res = await fetch('/api/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(posterPayload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Backend rendering failed');
    }
    return await res.json();
  },

  // -------------------------------------------------------------------------
  // Google Business Profile OAuth & Location Selection
  // -------------------------------------------------------------------------
  async getGoogleStatus() {
    try {
      const res = await fetch('/api/google/status');
      if (!res.ok) throw new Error(`Failed to fetch Google status: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Google status unavailable:', err);
      return {
        platform: 'google_business_profile',
        oauth_configured: false,
        connected: false,
        status: 'disconnected',
        api_access_status: 'not_configured'
      };
    }
  },

  async startGoogleOAuth() {
    const res = await fetch('/api/google/oauth/start');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to start Google OAuth');
    }
    return await res.json();
  },

  async disconnectGoogle() {
    const res = await fetch('/api/google/disconnect', { method: 'POST' });
    if (!res.ok) throw new Error('Failed to disconnect Google account');
    return await res.json();
  },

  async getGoogleAccounts() {
    const res = await fetch('/api/google/accounts');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err.detail?.message || err.detail || 'Failed to fetch Google accounts';
      throw new Error(msg);
    }
    return await res.json();
  },

  async getGoogleLocations(accountId) {
    const res = await fetch(`/api/google/accounts/${encodeURIComponent(accountId)}/locations`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err.detail?.message || err.detail || 'Failed to fetch Google locations';
      throw new Error(msg);
    }
    return await res.json();
  },

  async selectGoogleLocation(payload) {
    const res = await fetch('/api/google/location/select', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to save Google location');
    }
    return await res.json();
  },

  async previewGooglePayload(payload) {
    const res = await fetch('/api/google/format-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  // -------------------------------------------------------------------------
  // Multi-Platform Publishing, Scheduling & History
  // -------------------------------------------------------------------------
  async createOrPublishPost(payload) {
    const res = await fetch('/api/publishing/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to publish or schedule post');
    }
    return await res.json();
  },

  async getPublishedPosts(limit = 50) {
    try {
      const res = await fetch(`/api/publishing/posts?limit=${limit}`);
      if (!res.ok) throw new Error(`Failed to fetch publishing history: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Publishing history unavailable:', err);
      return { total: 0, posts: [] };
    }
  },

  async publishPostNow(postId) {
    const res = await fetch(`/api/publishing/posts/${encodeURIComponent(postId)}/publish`, {
      method: 'POST'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to publish post');
    }
    return await res.json();
  },

  async retryPostPlatform(postId, platform) {
    const res = await fetch(
      `/api/publishing/posts/${encodeURIComponent(postId)}/retry/${encodeURIComponent(platform)}`,
      { method: 'POST' }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Failed to retry ${platform}`);
    }
    return await res.json();
  },

  // -----------------------------------------------------------------------
  // Stage 2C: /api/v2/* Content Versioning, Review History & Batch APIs
  // -----------------------------------------------------------------------
  buildContentV2Payload(post, meta = {}) {
    const bulletList = Array.isArray(post?.points) && post.points.length
      ? post.points
      : (Array.isArray(post?.keyPoints) && post.keyPoints.length
        ? post.keyPoints
        : (Array.isArray(post?.deliverables) && post.deliverables.length
          ? post.deliverables
          : (Array.isArray(post?.requirements) ? post.requirements : [])));
    const hashtags = Array.isArray(post?.hashtags) ? post.hashtags.map(String) : [];

    return {
      source_mode: meta.source_mode || 'single',
      batch_id: meta.batch_id || null,
      keyword_id: meta.keyword_id || post?.keyword_id || null,
      topic: String(meta.topic || post?.topic || post?.headline || 'Untitled Topic').trim(),
      category: String(meta.category || post?.category || post?.detected_category || 'services').trim(),
      template_id: String(meta.template_id || post?.styleId || 'signature-orange-1080').trim(),
      platform: meta.platform || post?.platform || null,
      format_id: String(meta.format_id || post?.formatId || 'instagram-square').trim(),
      initial_version: {
        origin: 'ai_generated',
        model_used: post?.model_used || 'groq',
        headline: String(post?.headline || post?.title || 'Untitled Headline').trim(),
        subheadline: post?.subheadline || post?.tagline || null,
        description: post?.description || null,
        bullet_points: bulletList.map((b) => String(b)),
        cta: post?.cta || null,
        secondary_message: post?.secondaryMessage || post?.keyMessage || null,
        linkedin_caption: post?.caption || null,
        hashtags,
        raw_payload: {
          headline: post?.headline || '',
          subheadline: post?.subheadline || '',
          description: post?.description || '',
          points: bulletList.map((b) => String(b)),
          cta: post?.cta || '',
          secondaryMessage: post?.secondaryMessage || '',
          caption: post?.caption || '',
          hashtags,
          styleId: meta.template_id || post?.styleId || '',
          formatId: meta.format_id || post?.formatId || 'instagram-square',
        },
        change_summary: meta.change_summary || 'Initial AI-generated version',
        created_by: meta.created_by || 'user',
      },
    };
  },

  async createContentV2(payload) {
    const res = await fetch('/api/v2/contents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to persist generated content');
    }
    return await res.json();
  },

  async listContentsV2(params = {}) {
    try {
      const qs = new URLSearchParams();
      if (params.category) qs.set('category', params.category);
      if (params.review_status) qs.set('review_status', params.review_status);
      if (params.batch_id) qs.set('batch_id', params.batch_id);
      if (params.include_archived) qs.set('include_archived', 'true');
      if (params.search) qs.set('search', params.search);
      if (params.limit) qs.set('limit', String(params.limit));
      const res = await fetch(`/api/v2/contents?${qs.toString()}`);
      if (!res.ok) throw new Error(`Failed to list contents: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Could not list v2 contents:', err);
      return [];
    }
  },

  async getContentDetailV2(contentId) {
    const res = await fetch(`/api/v2/contents/${encodeURIComponent(contentId)}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to load content history');
    }
    return await res.json();
  },

  async appendContentVersionV2(contentId, versionPayload) {
    const res = await fetch(`/api/v2/contents/${encodeURIComponent(contentId)}/versions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(versionPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to save new content version');
    }
    return await res.json();
  },

  async restoreContentVersionV2(contentId, versionNumber, createdBy = 'user') {
    const res = await fetch(
      `/api/v2/contents/${encodeURIComponent(contentId)}/restore/${encodeURIComponent(versionNumber)}?created_by=${encodeURIComponent(createdBy)}`,
      { method: 'POST' }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to restore version');
    }
    return await res.json();
  },

  async createContentReviewV2(contentId, reviewPayload) {
    const res = await fetch(`/api/v2/contents/${encodeURIComponent(contentId)}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to record review transition');
    }
    return await res.json();
  },

  async createBulkBatchV2(batchPayload) {
    const res = await fetch('/api/v2/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batchPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to create bulk batch');
    }
    return await res.json();
  },

  async updateBulkBatchV2(batchId, updatePayload) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatePayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to update bulk batch');
    }
    return await res.json();
  },

  async savePosterV2(posterPayload) {
    const res = await fetch('/api/v2/posters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(posterPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to save v2 poster metadata');
    }
    return await res.json();
  },

  async listPostersV2(contentId = null, limit = 50, filters = {}) {
    try {
      const qs = new URLSearchParams({ limit: String(limit) });
      if (contentId) qs.set('content_id', contentId);
      if (filters.platform) qs.set('platform', filters.platform);
      if (filters.batch_id) qs.set('batch_id', filters.batch_id);
      if (filters.publishing_status) qs.set('publishing_status', filters.publishing_status);
      if (filters.source_mode) qs.set('source_mode', filters.source_mode);
      const res = await fetch(`/api/v2/posters?${qs.toString()}`);
      if (!res.ok) throw new Error(`Failed to list v2 posters: ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Could not list v2 posters:', err);
      return [];
    }
  },

  async startBulkBatchV2(startPayload) {
    const res = await fetch('/api/v2/batches/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(startPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to start bulk batch');
    }
    return await res.json();
  },

  async getActiveBulkBatchV2() {
    try {
      const res = await fetch('/api/v2/batches/active');
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async getBulkBatchDetailV2(batchId) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to load bulk batch');
    }
    return await res.json();
  },

  async stopBulkBatchV2(batchId) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}/stop`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to stop batch');
    }
    return await res.json();
  },

  async resumeBulkBatchV2(batchId) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}/resume`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to resume batch');
    }
    return await res.json();
  },

  async retryFailedBulkBatchV2(batchId) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}/retry-failed`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to retry failed items');
    }
    return await res.json();
  },

  async clearActiveBulkBatchV2(batchId) {
    const res = await fetch(`/api/v2/batches/${encodeURIComponent(batchId)}/clear`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to clear active batch');
    }
    return await res.json();
  },

  async getPublishingPlatformsStatus() {
    try {
      const res = await fetch('/api/publishing/platforms/status');
      if (!res.ok) return { platforms: {} };
      return await res.json();
    } catch {
      return { platforms: {} };
    }
  },

  async getWorkspaceSettingV2(key) {
    try {
      const res = await fetch(`/api/v2/settings/${encodeURIComponent(key)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async saveWorkspaceSettingV2(key, settingValue) {
    const res = await fetch(`/api/v2/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setting_value: settingValue || {} }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Failed to save ${key} settings`);
    }
    return await res.json();
  },

  async uploadBrandLogoV2(file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/v2/brand/logo', {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Logo upload failed');
    }
    return await res.json();
  },

  async publishBatchItem(itemId, isRetry = false) {
    const res = await fetch(`/api/publishing/batch-items/${encodeURIComponent(itemId)}/publish?is_retry=${isRetry ? 'true' : 'false'}`, {
      method: 'POST',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Publishing failed (${res.status})`);
    }
    return data;
  },

  async publishBatchItems(batchId, itemIds = null) {
    const res = await fetch(`/api/publishing/batches/${encodeURIComponent(batchId)}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_ids: itemIds }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Bulk publish failed (${res.status})`);
    }
    return data;
  }
};
