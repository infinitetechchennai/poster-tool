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
  }
};
