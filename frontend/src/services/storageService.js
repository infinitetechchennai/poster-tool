/**
 * Local storage service for brand profile, saved posts, and app settings
 */

const STORAGE_KEYS = {
  BRAND: 'postcraft_brand_settings',
  POSTS: 'postcraft_saved_posts',
  SETTINGS: 'postcraft_app_settings',
  CORRECTIONS: 'postcraft_learning_corrections'
};

export const DEFAULT_BRAND = {
  companyName: 'Infinitetech Ai',
  logoUrl: '/logo.png',
  websiteUrl: 'www.infinitetechai.com',
  phone: '+91-9884777171',
  primaryColor: '#00a2a2',
  secondaryColor: '#0f172a',
  defaultCta: 'Transform Your Business with Infinitetech Ai →',
  preferredFormat: 'instagram-square',
  defaultStyle: 'hiring-master-1080',
  hrEmail: 'hr@infinitetechai.com'
};

export const DEFAULT_SETTINGS = {
  ollamaEnabled: false,
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama3',
  pollinationsApiKey: '',
  pollinationsModel: 'flux'
};

export const storageService = {
  // Brand Profile
  getBrandSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BRAND);
      if (data) {
        const parsed = JSON.parse(data);
        // Migrate legacy placeholder defaults while respecting explicitly cleared user fields (empty string '')
        let needsSave = false;
        if (parsed.logoUrl === undefined || parsed.companyName === 'Acme Technologies' || parsed.companyName === 'Infinite Tech') {
          if (parsed.logoUrl === undefined) parsed.logoUrl = '/logo.png';
          if (parsed.companyName === 'Acme Technologies' || parsed.companyName === 'Infinite Tech') {
            parsed.companyName = 'Infinitetech Ai';
            parsed.defaultCta = 'Transform Your Business with Infinitetech Ai →';
          }
          needsSave = true;
        }
        if (parsed.websiteUrl === undefined || parsed.websiteUrl === 'www.infinitetech.ai') {
          parsed.websiteUrl = 'www.infinitetechai.com';
          needsSave = true;
        }
        if (parsed.phone === undefined) {
          parsed.phone = DEFAULT_BRAND.phone;
          needsSave = true;
        }
        if (!parsed.primaryColor) {
          parsed.primaryColor = '#00a2a2';
          needsSave = true;
        }
        if (!parsed.secondaryColor) {
          parsed.secondaryColor = '#0f172a';
          needsSave = true;
        }
        if (parsed.hrEmail === undefined) {
          parsed.hrEmail = DEFAULT_BRAND.hrEmail;
          needsSave = true;
        }
        if (needsSave) {
          localStorage.setItem(STORAGE_KEYS.BRAND, JSON.stringify(parsed));
        }
        return { ...DEFAULT_BRAND, ...parsed };
      }
      return DEFAULT_BRAND;
    } catch (e) {
      console.warn('Failed to load brand settings:', e);
      return DEFAULT_BRAND;
    }
  },

  saveBrandSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEYS.BRAND, JSON.stringify(settings));
      return true;
    } catch (e) {
      console.error('Failed to save brand settings:', e);
      return false;
    }
  },

  // Saved Posts
  getSavedPosts() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const data = localStorage.getItem(STORAGE_KEYS.POSTS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Failed to load saved posts:', e);
      return [];
    }
  },

  savePost(post) {
    try {
      const posts = this.getSavedPosts();
      const existingIndex = posts.findIndex(p => p.id === post.id);

      const postToSave = {
        ...post,
        id: post.id || `post_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        updatedAt: new Date().toISOString()
      };

      if (existingIndex >= 0) {
        posts[existingIndex] = postToSave;
      } else {
        posts.unshift(postToSave);
      }

      localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
      return postToSave;
    } catch (e) {
      console.error('Failed to save post:', e);
      return null;
    }
  },

  deletePost(id) {
    try {
      const posts = this.getSavedPosts().filter(p => p.id !== id);
      localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
      return true;
    } catch (e) {
      console.error('Failed to delete post:', e);
      return false;
    }
  },


  // --- In-Context Learning & Few-Shot Exemplars (Step 4) ---
  recordCorrection(post, diffs = []) {
    try {
      if (!diffs || diffs.length === 0) return;
      const raw = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      const list = raw ? JSON.parse(raw) : [];
      list.unshift({
        id: `corr_${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: post?.category || 'general',
        headline: post?.headline || '',
        diffs
      });
      // Keep most recent 25 corrections
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(list.slice(0, 25)));
    } catch (e) {
      console.warn('Could not record user correction:', e);
    }
  },

  getApprovedExemplars(category, limit = 3) {
    try {
      const posts = this.getSavedPosts();
      if (!posts || posts.length === 0) return [];

      // Filter by category first
      let matches = posts.filter(p => (p.category || '').toLowerCase() === (category || '').toLowerCase());
      if (matches.length < limit) {
        // Supplement with other approved posts
        const others = posts.filter(p => (p.category || '').toLowerCase() !== (category || '').toLowerCase());
        matches = [...matches, ...others];
      }

      return matches.slice(0, limit).map(p => ({
        category: p.category || category,
        headline: p.headline || '',
        tagline: p.tagline || p.description || '',
        features: p.features || [],
        keyPoints: p.keyPoints || [],
        role: p.role,
        techStack: p.techStack,
        requirements: p.requirements,
        serviceName: p.serviceName,
        deliverables: p.deliverables,
        cta: p.cta || '',
        wasCorrected: Boolean(p.wasCorrectedByUser)
      }));
    } catch (e) {
      console.warn('Could not get approved exemplars:', e);
      return [];
    }
  },

  getUserCorrectionLessons(category) {
    try {
      if (typeof localStorage === 'undefined') return '';
      const raw = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      if (!raw) return '';
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return '';

      const relevant = list.filter(c => !category || c.category === category).slice(0, 3);
      if (relevant.length === 0) return '';

      return relevant.map(item => {
        const diffSummaries = (item.diffs || []).map(d => {
          if (d.field === 'headline') {
            return `User corrected headline from "${d.before}" to "${d.after}"`;
          }
          if (d.field === 'features') {
            return `User refined capability cards to be more concise and metric-driven`;
          }
          if (d.field === 'cta') {
            return `User refined CTA to "${d.after}"`;
          }
          return `User adjusted ${d.field}`;
        }).join('; ');
        return `- Post "${item.headline}": ${diffSummaries}`;
      }).join('\n');
    } catch (e) {
      return '';
    }
  },

  getPostById(id) {
    const posts = this.getSavedPosts();
    return posts.find(p => p.id === id) || null;
  },

  // App Settings (Ollama, etc)
  getAppSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  },

  saveAppSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      return true;
    } catch (e) {
      return false;
    }
  },

  // Export / Import
  exportAllData() {
    return {
      brand: this.getBrandSettings(),
      posts: this.getSavedPosts(),
      settings: this.getAppSettings(),
      exportDate: new Date().toISOString()
    };
  },

  importAllData(data) {
    try {
      if (data.brand) this.saveBrandSettings(data.brand);
      if (data.posts && Array.isArray(data.posts)) {
        localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(data.posts));
      }
      if (data.settings) this.saveAppSettings(data.settings);
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  },

  clearAllData() {
    try {
      localStorage.removeItem(STORAGE_KEYS.BRAND);
      localStorage.removeItem(STORAGE_KEYS.POSTS);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      return true;
    } catch (e) {
      return false;
    }
  }
};
