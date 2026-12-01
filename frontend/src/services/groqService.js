import { storageService } from './storageService.js';
import { buildGroqSystemPrompt, buildGroqUserPrompt } from './groqPrompts.js';
import { validateDualOutput, normalizeDualOutput, toLegacyPostFormat } from './groqSchema.js';
import { parseNaturalLanguageBrief } from './contentGenerator.js';

/**
 * Groq AI Service — Phase 1.1 Secure Architecture
 * 
 * Security:
 * - Directs content generation to the FastAPI backend (/api/content/generate-groq)
 *   where GROQ_API_KEY is stored securely server-side.
 * - API keys are NEVER exposed in Vite frontend bundles.
 * - Supports custom client-side key override via localStorage if explicitly configured by user.
 */

const DEFAULT_GROQ_MODEL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GROQ_MODEL) ||
  (typeof process !== 'undefined' && (process.env?.VITE_GROQ_MODEL || process.env?.GROQ_MODEL)) ||
  'qwen/qwen3.8-27b';

export const groqService = {
  /**
   * Checks whether Groq generation is available (backend server proxy or custom localStorage key).
   * Never exposes the backend server secret key to the browser!
   */
  getApiKey() {
    const localKey = (typeof localStorage !== 'undefined' && localStorage.getItem('postcraft_groq_api_key')) || '';
    if (localKey.trim()) {
      return localKey.trim();
    }
    // Return backend proxy indicator so UI components know Groq is enabled via backend
    return 'backend_proxy';
  },

  /**
   * Saves custom Groq API Key to localStorage if user explicitly enters their own key in UI
   */
  setApiKey(key) {
    if (key && key !== 'backend_proxy') {
      localStorage.setItem('postcraft_groq_api_key', key.trim());
    } else {
      localStorage.removeItem('postcraft_groq_api_key');
    }
  },

  /**
   * Automatically detects and refines category from input topic if not explicitly locked.
   */
  detectTopicCategory(topic = '', explicitCategory = 'hiring') {
    const t = (topic || '').toLowerCase();

    // 1. Festival & Celebrations (Top Priority)
    if (/festival|diwali|deepavali|pongal|sankranti|christmas|xmas|new year|eid|celebrat|thanksgiving|holiday|greetings|wishes/i.test(t)) {
      return 'festival';
    }

    // 2. Education & Academy Fellowships
    if (/\b(fellowship|academy|campus|bootcamp|curriculum|course|students|cohort|admissions)\b/i.test(t)) {
      return 'education';
    }

    // 3. Career Roadmap & Engineering Ladders
    if (/\b(roadmap|career ladder|junior to|senior to|principal engineer|career path|levels?)\b/i.test(t)) {
      return 'career-roadmap';
    }

    // 4. Hiring & Talent (High Priority)
    if (/\b(hiring|we'?re hiring|job|jobs|career|careers|vacancy|vacancies|recruitment|wanted|immediate joiner)\b/i.test(t) ||
        /\b(engineer|developer|architect|designer|lead)\s+wanted\b/i.test(t)) {
      return 'hiring';
    }

    // 5. Enterprise Services & Consulting
    if (/\b(services?|consulting|migration|modernization|architecture review|managed|soc2|sla|devops audit)\b/i.test(t)) {
      return 'services';
    }

    // 6. Knowledge, Editorial, Case Study, Thought Leadership
    if (/\b(how to|why|leaders|case study|before and after|scale|scaling|best practices|framework|guide|editorial|blueprint|lessons learned|deep dive|whitepaper)\b/i.test(t)) {
      return 'knowledge';
    }

    // 7. Product Launch & Software Showcase
    if (/\b(product|launch|features|app|platform|saas|software|engine|tool|tools|dashboard|copilot|gadget|hardware|v2\.0|release|beta)\b/i.test(t)) {
      return 'product';
    }

    return explicitCategory || 'hiring';
  },

  /**
   * Builds few-shot learning context from user's previously saved posts and corrections
   */
  buildFewShotContext(category, exemplars = [], lessons = '') {
    if ((!exemplars || exemplars.length === 0) && !lessons) {
      return '';
    }

    let lines = [];
    if (exemplars && exemplars.length > 0) {
      lines.push('APPROVED POST EXAMPLES FROM PREVIOUS SESSIONS (MATCH THIS USER-PREFERRED STYLE & TONE):');
      exemplars.forEach((ex, idx) => {
        lines.push(`\nExample ${idx + 1} (${ex.category ? ex.category.toUpperCase() : 'APPROVED'}${ex.wasCorrected ? ' - USER CORRECTED' : ''}):`);
        if (ex.headline) lines.push(`- Approved Headline: "${ex.headline}"`);
        if (ex.tagline) lines.push(`- Approved Tagline: "${ex.tagline}"`);
        if (Array.isArray(ex.badges) && ex.badges.length > 0) {
          lines.push(`- Approved Badges: [${ex.badges.map(b => `"${b}"`).join(', ')}]`);
        }
        if (Array.isArray(ex.keyPoints) && ex.keyPoints.length > 0) {
          lines.push(`- Approved Key Points:\n  * ${ex.keyPoints.slice(0, 4).join('\n  * ')}`);
        }
        if (ex.role) lines.push(`- Approved Role Title: "${ex.role}"`);
        if (ex.cta) lines.push(`- Approved CTA: "${ex.cta}"`);
      });
    }

    if (lessons) {
      lines.push('\nUSER CORRECTION LESSONS LEARNED (DO NOT REPEAT PREVIOUS MISTAKES):');
      lines.push(lessons);
    }

    return lines.join('\n');
  },

  /**
   * Safe JSON extraction with support for Markdown fences and partial repair
   */
  extractAndParseJson(text = '') {
    if (!text || typeof text !== 'string') return null;

    try {
      return JSON.parse(text.trim());
    } catch (_) {}

    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch && fenceMatch[1]) {
      try {
        return JSON.parse(fenceMatch[1].trim());
      } catch (_) {}
    }

    const bracketMatch = text.match(/\{[\s\S]*\}/);
    if (bracketMatch) {
      try {
        return JSON.parse(bracketMatch[0]);
      } catch (_) {
        try {
          const repaired = bracketMatch[0]
            .replace(/,\s*([}\]])/g, '$1')
            .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?:/g, '"$2":');
          return JSON.parse(repaired);
        } catch (_) {
          return null;
        }
      }
    }

    return null;
  },

  /**
   * Generates structured dual-output content:
   * Primary route: Secure FastAPI Backend endpoint (/api/content/generate-groq)
   * Fallback route: Custom user key from localStorage (if backend offline)
   */
  async generatePostAndImagePrompt(
    topicOrHeadline = '',
    brand = {},
    isHeadline = false,
    explicitCategory = null,
    userConstraints = {},
    selectionMode = 'auto',
    manualTemplateId = null
  ) {
    const activeCategory = selectionMode === 'manual'
      ? (explicitCategory || this.detectTopicCategory(topicOrHeadline))
      : (explicitCategory || null);

    // ── ROUTE 1: FASTAPI BACKEND (PRIMARY & SECURE) ──
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);

      const res = await fetch('/api/content/generate-groq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicOrHeadline,
          category: activeCategory,
          selection_mode: selectionMode,
          manual_template_id: manualTemplateId,
          brand,
          is_headline: isHeadline,
          user_constraints: userConstraints
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const result = await res.json();
        if (result.success && result.data) {
          return {
            success: true,
            model_used: result.model_used || result.data?.model_used || DEFAULT_GROQ_MODEL,
            data: result.data,
            dual_output: result.dual_output
          };
        }
        return {
          success: false,
          model_used: result.model_used || DEFAULT_GROQ_MODEL,
          error: result.error || 'Groq content generation failed validation.'
        };
      }
      return {
        success: false,
        error: `Backend Groq endpoint returned HTTP ${res.status}`
      };
    } catch (backendErr) {
      console.warn('Backend Groq endpoint unreachable or timed out:', backendErr.message);
      if (backendErr.name === 'AbortError') {
        return { success: false, error: 'Groq request timed out (rate-limit retry window exceeded). Please retry this row.' };
      }
    }

    // ── ROUTE 2: CLIENT-SIDE FALLBACK (ONLY IF USER CONFIGURED LOCAL KEY) ──
    const localKey = (typeof localStorage !== 'undefined' && localStorage.getItem('postcraft_groq_api_key')) || '';
    if (!localKey) {
      return { success: false, error: 'Groq generation failed. Ensure backend service is running on port 8000.' };
    }

    const parsedBrief = parseNaturalLanguageBrief(topicOrHeadline, activeCategory);
    if (parsedBrief.requiresClarification) {
      return {
        success: true,
        data: {
          category: activeCategory,
          detected_category: activeCategory,
          requires_clarification: true,
          clarification_question: parsedBrief.clarificationQuestion,
          interpreted_intent: parsedBrief.interpretedIntent,
          extracted_subject: '',
          missing_information: parsedBrief.missingInfo,
          headline: '',
          description: '',
          keyPoints: [],
          cta: ''
        },
        dual_output: {
          category: activeCategory,
          detected_category: activeCategory,
          requires_clarification: true,
          clarification_question: parsedBrief.clarificationQuestion,
          interpreted_intent: parsedBrief.interpretedIntent,
          extracted_subject: '',
          missing_information: parsedBrief.missingInfo,
          poster_content: null,
          linkedin_caption: null
        }
      };
    }

    let exemplars = [];
    let lessons = '';
    try {
      exemplars = storageService.getExemplars(activeCategory) || [];
      lessons = storageService.getLessonsLearned(activeCategory) || '';
    } catch (_) {}
    const fewShotContext = this.buildFewShotContext(activeCategory, exemplars, lessons);

    const systemPrompt = buildGroqSystemPrompt(activeCategory);
    const userPrompt = buildGroqUserPrompt(topicOrHeadline, activeCategory, brand, fewShotContext, userConstraints);

    const candidateModels = [
      DEFAULT_GROQ_MODEL,
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b'
    ];

    for (const model of candidateModels) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 16000);

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.45,
            max_tokens: 1800,
            response_format: { type: 'json_object' }
          }),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) continue;

        const data = await response.json();
        const rawContent = data.choices?.[0]?.message?.content || '';
        const parsed = this.extractAndParseJson(rawContent);

        if (!parsed) continue;

        const normalizedDual = normalizeDualOutput(parsed, topicOrHeadline, activeCategory, brand);
        const legacyData = toLegacyPostFormat(normalizedDual, topicOrHeadline, brand);

        return {
          success: true,
          data: legacyData,
          dual_output: normalizedDual
        };
      } catch (err) {
        console.warn(`Local key fallback failed for ${model}:`, err.message);
      }
    }

    return { success: false, error: 'Could not generate with Groq API' };
  }
};
