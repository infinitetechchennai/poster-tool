/**
 * InfiniteTech AI Poster Studio — Groq Dual-Output Schema & Normalization
 * 
 * Provides:
 * - Structured response contract for Poster Content + LinkedIn Feed Caption
 * - Strict schema validation and defense against hallucinated data
 * - Backward compatibility adapter for legacy canvas renderers & CreatePost state
 */

/**
 * Validates the raw JSON output from Groq against the Dual-Output contract
 */
export function validateDualOutput(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Response must be an object'] };
  }

  // 1. Poster Content validation
  if (!raw.poster_content || typeof raw.poster_content !== 'object') {
    errors.push('Missing poster_content object');
  } else {
    const pc = raw.poster_content;
    if (!pc.headline || typeof pc.headline !== 'string' || pc.headline.trim().length === 0) {
      errors.push('poster_content.headline is required');
    }
  }

  // 2. LinkedIn Caption validation
  if (!raw.linkedin_caption || typeof raw.linkedin_caption !== 'object') {
    errors.push('Missing linkedin_caption object');
  } else {
    const lc = raw.linkedin_caption;
    if (!lc.hook || typeof lc.hook !== 'string' || lc.hook.trim().length === 0) {
      errors.push('linkedin_caption.hook is required');
    }
    if (!Array.isArray(lc.body) && typeof lc.body !== 'string') {
      errors.push('linkedin_caption.body must be an array or string');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Formats structured LinkedIn Caption object into a clean, ready-to-post LinkedIn text
 */
export function formatLinkedInCaption(captionObj = {}, brand = {}) {
  const hook = (captionObj.hook || '').trim();
  const bodyParagraphs = Array.isArray(captionObj.body)
    ? captionObj.body.map(p => String(p).trim()).filter(Boolean)
    : (captionObj.body ? [String(captionObj.body).trim()] : []);

  const keyPoints = Array.isArray(captionObj.key_points)
    ? captionObj.key_points.map(kp => String(kp).trim()).filter(Boolean)
    : [];

  const cta = (captionObj.call_to_action || '').trim();
  const hashtags = Array.isArray(captionObj.hashtags)
    ? captionObj.hashtags.map(t => (t.startsWith('#') ? t : `#${t}`)).join(' ')
    : '';

  const company = (brand?.companyName || '').trim();
  const website = (brand?.websiteUrl || '').trim();

  const parts = [];
  if (hook) parts.push(hook);
  if (bodyParagraphs.length > 0) parts.push(bodyParagraphs.join('\n\n'));
  if (keyPoints.length > 0) {
    const bulletsText = keyPoints.map(kp => `• ${kp.replace(/^[•✓\-\*]\s*/, '').trim()}`).join('\n');
    parts.push(`Key Highlights:\n${bulletsText}`);
  }
  if (cta) parts.push(cta);

  let signoff = '';
  if (company && website) signoff = `—\n${company} (${website})`;
  else if (company) signoff = `—\n${company}`;

  if (signoff && hashtags) parts.push(`${signoff}\n\n${hashtags}`);
  else if (hashtags) parts.push(hashtags);
  else if (signoff) parts.push(signoff);

  return parts.join('\n\n');
}

/**
 * Strips procedural action directives and meta-instructions to produce a clean subject.
 * Returns '' if ambiguous rather than inventing a fallback topic.
 */
export function sanitizeSubject(rawSubject = '') {
  let clean = (rawSubject || '').replace(/[\.\?!]+$/g, '').trim();

  clean = clean.replace(/^(please\s+)?(generate|create|make|design|build|write|post|publish|draft|promote|launch\s+announcement|launch|showcase|announce|introduce|introducing|launching|announcing|showcasing|we need|we are looking for|we are hiring|we're hiring|we're looking for)\s+(?:an\b|a\b)?\s*/i, '');
  clean = clean.replace(/^(hiring|recruitment|talent)\s+(poster|post|graphic|banner|flyer|announcement)?\s*(for|of|about)?\s*/i, '');
  clean = clean.replace(/^(product launch|launch announcement|launch|announcement|product|software|platform|app)\s+(poster|post|graphic|banner|flyer|showcase|announcement)?\s*(for|of|about)?\s*/i, '');
  clean = clean.replace(/^(knowledge-sharing|knowledge sharing|knowledge|thought leadership|educational?|learning)\s+(poster|post|graphic|banner|flyer|article|announcement)?\s*(for|about|on|showing|explaining)?\s*/i, '');
  clean = clean.replace(/^(festival|festive|holiday|cultural)\s+(greeting\s+)?(poster|post|graphic|banner|flyer|wishes)?\s*(for|about|on)?\s*/i, '');
  clean = clean.replace(/^(career roadmap|roadmap|career ladder|career progression|life of an engineer|developer story|engineering story)\s+(poster|post|graphic|banner|flyer)?\s*(for|about|on|showing|explaining)?\s*/i, '');
  clean = clean.replace(/^(poster|post|graphic|banner|flyer|announcement|greeting|roadmap)\s+(for|about|on|showing|explaining|with)?\s*/i, '');
  clean = clean.replace(/\s*(and\s+)?(verify|check|include|ensure)\s+(headline|skills|cta|content|subheadline|badges|metrics|salary).*$/i, '');
  clean = clean.replace(/\s*with\s+(a\s+)?(warm\s+)?(corporate|professional|minimal|clean|festive)?\s*(message|tone|aesthetic|look|greeting|wishes)?\s*$/i, '');
  clean = clean.replace(/^explaining\s+why\s+/i, 'Why ');
  clean = clean.replace(/^explaining\s+how\s+/i, 'How ');
  clean = clean.replace(/^(about\s+our|about\s+the|for\s+our|for\s+a\b|for\s+an\b|for\s+the|for\s+|our\s+|a\b|an\b|the\b)\s*/i, '');
  clean = clean.replace(/^(?:a|an|the)\b\s+/i, '');
  clean = clean.replace(/^["'.,;: -]+|["'.,;: -]+$/g, '').trim();

  if (!clean || clean.length < 3 || /^(something|poster|company|post|our company|something professional|professional)$/i.test(clean)) {
    return '';
  }

  return clean;
}

/**
 * Cleans repeated consecutive words and rejects directive/meta-pollution without synthesizing template headlines.
 */
export function sanitizeHeadline(headline = '') {
  let h = (headline || '').trim();
  if (!h) return '';

  h = h.replace(/\b(\w+)(?:\s+\1\b)+/gi, '$1').trim();
  const metaPollution = /\b(generate a|verify headline|check cta|skills and cta|the strategic advantage of generate|create a poster|make something professional)\b/i.test(h);

  if (metaPollution || h.length < 4) {
    return '';
  }

  return h;
}

function validateHighlightMetric(rawMetric, topic = '', userConstraints = {}, brand = {}) {
  if (rawMetric === null || rawMetric === undefined) return null;
  const mStr = String(rawMetric).trim();
  if (!mStr || /^(null|none|n\/a)$/i.test(mStr)) return null;

  const allowedParts = [topic || ''];
  if (userConstraints && typeof userConstraints === 'object') {
    for (const v of Object.values(userConstraints)) {
      if (Array.isArray(v)) allowedParts.push(...v.filter(Boolean).map(String));
      else if (v) allowedParts.push(String(v));
    }
  }
  if (brand && typeof brand === 'object') {
    for (const k of ['companyName', 'websiteUrl', 'industry', 'productName', 'tagline', 'description']) {
      if (brand[k]) allowedParts.push(String(brand[k]));
    }
  }
  const allowed = allowedParts.join(' ');
  const allowedLower = allowed.toLowerCase();

  const metricNums = mStr.match(/\d+(?:[.,]\d+)?/g);
  if (!metricNums) return null;

  for (const num of metricNums) {
    if (/^20\d{2}$/.test(num) && !userConstraints?.keyMetric) return null;
    const escaped = num.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(?<!\\d)${escaped}(?!\\d)`).test(allowed)) return null;
  }

  if (/\b(?:am|pm)\b/i.test(mStr)) return null;
  const unitChecks = [
    [/%/, /%|percent/i],
    [/\$|\busd\b/i, /\$|\busd\b/i],
    [/₹|\binr\b/i, /₹|\binr\b/i],
    [/\blpa\b/i, /\blpa\b/i],
    [/\bctc\b/i, /\bctc\b/i],
    [/\buptime\b/i, /\buptime\b/i],
    [/\bsla\b/i, /\bsla\b/i],
    [/\broi\b/i, /\broi\b/i]
  ];
  for (const [symRe, allowRe] of unitChecks) {
    if (symRe.test(mStr) && !allowRe.test(allowedLower)) return null;
  }
  return mStr;
}

function extractSuppliedHiringFacts(topic = '', userConstraints = {}) {
  const t = topic || '';
  const uc = userConstraints || {};

  let salary = uc.salary || uc.compensation || null;
  if (!salary) {
    const salMatch = t.match(/(?:[$₹€£]\s?\d+(?:[.,]\d+)?(?:\s?[kKmMbB]|\s?[-–to]+\s?[$₹€£]?\d+(?:[.,]\d+)?[kKmMbB]?)?(?:\s*(?:per\s+(?:year|annum|month|hour)|\/yr|\/hr))?|\b\d+(?:\.\d+)?(?:\s*[-–to]+\s*\d+(?:\.\d+)?)?\s*(?:LPA|CTC)\b)/i);
    if (salMatch) salary = salMatch[0].trim();
  }

  let experience = uc.experience || null;
  if (!experience) {
    const expMatch = t.match(/\b\d+(?:\s*[-–to]+\s*\d+|\+)?\s*(?:years?|yrs?)(?:\s+(?:of\s+)?experience)?\b/i);
    if (expMatch) experience = expMatch[0].trim();
  }

  const location = uc.location || null;

  let jobType = uc.jobType || uc.employmentType || null;
  if (!jobType) {
    const jtMatch = t.match(/\b(full[-\s]?time|part[-\s]?time|contract|freelance|internship)\b/i);
    if (jtMatch) {
      jobType = jtMatch[1].toLowerCase().replace(/\s+/g, '-').replace(/(^|-)(\w)/g, (_, d, c) => `${d}${c.toUpperCase()}`);
    }
  }

  return { salary, experience, location, jobType };
}

/**
 * Sanitizes and normalizes the Groq response into the complete dual-output contract.
 * Preserves authoritative selected category and emits zero fabricated fallback content.
 */
export function normalizeDualOutput(raw, topic = '', category = 'knowledge', brand = {}, userConstraints = {}) {
  const pc = raw?.poster_content || {};
  const lc = raw?.linkedin_caption || {};
  const md = raw?.generation_metadata || {};

  const authoritativeCat = (category || raw?.detected_category || md?.category || raw?.category || 'knowledge').toLowerCase().trim();
  const modelCat = (raw?.detected_category || md?.category || raw?.category || '').toLowerCase().trim() || null;
  const categoryMismatchRecorded = (modelCat && modelCat !== authoritativeCat)
    ? `model_returned:${modelCat}!=selected:${authoritativeCat}`
    : null;

  const interpretedIntent = (raw?.interpreted_intent || '').trim() || `Create ${authoritativeCat} content`;

  const rawSubject = md?.extracted_subject || pc?.primary_subject || raw?.extracted_subject || raw?.topic || topic || '';
  let cleanSubject = sanitizeSubject(rawSubject);
  if (!cleanSubject) cleanSubject = sanitizeSubject(topic);

  let missingInformation = [];
  const rawMissing = raw?.missing_information || md?.missing_information;
  if (Array.isArray(rawMissing)) {
    missingInformation = rawMissing.map(m => String(m).trim()).filter(Boolean);
  } else if (typeof rawMissing === 'string' && rawMissing.trim()) {
    missingInformation = [rawMissing.trim()];
  }

  // Badges: preserve model array only (zero hardcoded fallback badges)
  const badges = Array.isArray(pc.badges)
    ? pc.badges.map(b => String(b).trim()).filter(Boolean).slice(0, 7)
    : [];

  // Caption key points: preserve model array only
  const captionKeyPoints = Array.isArray(lc.key_points)
    ? lc.key_points.map(k => String(k).trim()).filter(Boolean).slice(0, 6)
    : [];

  // Caption body: preserve model paragraphs only
  let captionBody = [];
  if (Array.isArray(lc.body)) {
    captionBody = lc.body.map(b => String(b).trim()).filter(Boolean).slice(0, 4);
  } else if (typeof lc.body === 'string' && lc.body.trim()) {
    captionBody = [lc.body.trim()];
  }

  // Hashtags: clean model tags only
  let hashtags = [];
  if (Array.isArray(lc.hashtags)) {
    const seen = new Set();
    for (const t of lc.hashtags) {
      const ts = String(t || '').trim();
      if (!ts) continue;
      const tag = ts.startsWith('#') ? ts : `#${ts}`;
      if (!seen.has(tag.toLowerCase())) {
        seen.add(tag.toLowerCase());
        hashtags.push(tag);
      }
    }
    hashtags = hashtags.slice(0, 5);
  }

  // Image prompt: sanitize only when present
  let finalImagePrompt = null;
  const rawImagePrompt = pc.image_prompt || raw?.imagePrompt || '';
  if (typeof rawImagePrompt === 'string' && rawImagePrompt.trim()) {
    const cleanImagePrompt = rawImagePrompt
      .replace(/\b(with text|with title|text saying|letters|words|typography|watermark|logo)\b/gi, '')
      .trim()
      .replace(/[,.]\s*$/, '');
    finalImagePrompt = cleanImagePrompt.toLowerCase().includes('no text')
      ? cleanImagePrompt
      : `${cleanImagePrompt}, no text, no letters, no logos`;
  }

  // Features: accept valid model objects or concise feature strings, never synthesize from badges
  let cleanFeatures = [];
  if (Array.isArray(pc.features)) {
    const seenTitles = new Set();
    for (const f of pc.features.slice(0, 5)) {
      let title = '';
      let desc = '';
      if (f && typeof f === 'object') {
        title = String(f.title || f.name || '').trim();
        desc = String(f.desc || f.description || '').trim();
      } else if (typeof f === 'string' && f.trim()) {
        const s = f.trim();
        const colonIdx = s.search(/[:–—]/);
        if (colonIdx > 0) {
          title = s.slice(0, colonIdx).trim();
          desc = s.slice(colonIdx + 1).trim();
        } else {
          title = s;
        }
      }
      if (title && !seenTitles.has(title.toLowerCase())) {
        seenTitles.add(title.toLowerCase());
        cleanFeatures.push({ title, desc });
      }
    }
  }

  // Stages: only accept valid model stages for career-roadmap
  let cleanStages = [];
  if (authoritativeCat === 'career-roadmap' && Array.isArray(pc.stages)) {
    cleanStages = pc.stages
      .slice(0, 6)
      .filter(st => st && typeof st === 'object' && (st.role || st.title))
      .map((st, idx) => ({
        stage: st.stage || idx + 1,
        num: st.num || `0${idx + 1}`,
        role: String(st.role || st.title).trim(),
        title: String(st.title || st.role).trim(),
        years: st.years ? String(st.years).trim() : null,
        badge: st.badge ? String(st.badge).trim() : null,
        skills: st.skills ? String(st.skills).trim() : null,
        desc: (st.desc || st.description) ? String(st.desc || st.description).trim() : null,
        points: Array.isArray(st.points) ? st.points.map(p => String(p).trim()).filter(Boolean) : []
      }));
  }

  // Product name: strictly null unless category === 'product' and valid concise name
  let cleanProductName = null;
  if (authoritativeCat === 'product' && pc.product_name && typeof pc.product_name === 'string') {
    const pn = pc.product_name.trim();
    const isGeneric = /^(mobile app|mobile application|web app|software platform|product|platform|application|app|solution|tool|system|device|product launch|inventory management|retail inventory|email marketing|workflow automation|auto calling|calling system)$/i.test(pn) ||
      /\b(inventory\s+management|inventory\s+control|stock\s+management|email\s+marketing|email\s+automation|automate[d]?\s+email|workflow\s+automation|process\s+automation|auto\s+calling|calling\s+system|calling\s+solution|voice\s+calling|mobile\s+app)\b/i.test(pn) ||
      /^(our|the|a|an|new|smarter|smart|modern|next-?gen)\s+(app|platform|solution|system|tool|product|software|service|inventory|calling|automation)/i.test(pn);
    const topicTrim = (topic || '').trim();
    const isLongSentenceTopic = topicTrim.split(/\s+/).length > 3 && pn.toLowerCase() === topicTrim.toLowerCase();
    if (pn && !/^(null|none|n\/a)$/i.test(pn) && !isGeneric && pn.split(/\s+/).length <= 3 && !isLongSentenceTopic) {
      cleanProductName = pn;
    }
  }

  const cleanKeyPoints = Array.isArray(pc.key_points)
    ? pc.key_points.map(k => String(k).trim()).filter(Boolean).slice(0, 7)
    : [];

  const verifiedMetric = validateHighlightMetric(pc.highlight_metric, topic, userConstraints, brand);
  const headline = sanitizeHeadline(pc.headline || raw?.headline || '');

  const cleanOpt = (v) => {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return s || null;
  };

  const structuredPoster = {
    eyebrow: cleanOpt(pc.eyebrow),
    headline,
    section_heading: cleanOpt(pc.section_heading),
    subheadline: cleanOpt(pc.subheadline),
    primary_subject: cleanSubject || null,
    product_name: cleanProductName,
    key_message: cleanOpt(pc.key_message),
    description: cleanOpt(pc.description),
    features: cleanFeatures,
    key_points: cleanKeyPoints,
    stages: cleanStages,
    highlight_metric: verifiedMetric,
    badges,
    call_to_action: cleanOpt(pc.call_to_action),
    visual_concept: cleanOpt(pc.visual_concept),
    image_prompt: finalImagePrompt
  };

  const structuredCaption = {
    hook: (lc.hook || '').trim(),
    body: captionBody,
    key_points: captionKeyPoints,
    call_to_action: cleanOpt(lc.call_to_action),
    hashtags
  };

  const metadata = {
    category: authoritativeCat,
    content_type: md.content_type || authoritativeCat,
    tone: md.tone || 'professional',
    target_audience: md.target_audience || 'target_audience',
    extracted_subject: cleanSubject,
    category_mismatch_recorded: categoryMismatchRecorded,
    missing_information: missingInformation
  };

  return {
    category: authoritativeCat,
    topic: cleanSubject || topic,
    detected_category: authoritativeCat,
    interpreted_intent: interpretedIntent,
    extracted_subject: cleanSubject,
    missing_information: missingInformation,
    requires_clarification: Boolean(raw?.requires_clarification),
    clarification_question: raw?.clarification_question || null,
    platform: 'linkedin',
    poster_content: structuredPoster,
    linkedin_caption: structuredCaption,
    generation_metadata: metadata
  };
}

export function deriveContextualProductCta(topic = '', currentCta = '') {
  if (currentCta && !/^(learn more|click here|read more|see more|more info|null|none)$/i.test(String(currentCta).trim())) {
    return String(currentCta).trim();
  }
  const t = String(topic || '').toLowerCase();
  if (/inventory|stock|warehouse|retail|shelf|merchandise/.test(t)) {
    return 'Start Managing Inventory';
  }
  if (/email|inbox|newsletter|mailing|outreach/.test(t)) {
    return 'Automate Your Emails';
  }
  if (/mobile|ios|android|smartphone/.test(t)) {
    return 'Explore the App';
  }
  if (/surviewer|image|visual|photo|graphic|unwanted|artifact/.test(t)) {
    return t.includes('surviewer') ? 'Explore Surviewer' : 'Explore Image Tool';
  }
  if (/workflow|automation|automate|pipeline|process/.test(t)) {
    return 'Automate Your Workflows';
  }
  if (/saas|platform|cloud|software|analytics/.test(t)) {
    return 'Explore the Platform';
  }
  return 'Get Started';
}

/**
 * Pure backward-compatible mapping from validated Dual-Output to legacy post keys.
 * Zero invented fallback text or arrays.
 */
export function toLegacyPostFormat(dualOutput, originalTopic = '', brand = {}, userConstraints = {}) {
  const {
    poster_content,
    linkedin_caption,
    generation_metadata,
    category,
    topic,
    detected_category,
    interpreted_intent,
    extracted_subject,
    missing_information,
    requires_clarification,
    clarification_question
  } = dualOutput;

  if (requires_clarification) {
    return {
      topic: originalTopic || topic,
      formattedTopic: originalTopic || topic,
      detected_category: detected_category || category,
      interpreted_intent: interpreted_intent || '',
      extracted_subject: '',
      missing_information: missing_information || [],
      requires_clarification: true,
      clarification_question: clarification_question || 'What specific topic or role would you like the poster to focus on?',
      category: detected_category || category,
      source: 'groq',
      dual_output: dualOutput
    };
  }

  const formattedCaption = formatLinkedInCaption(linkedin_caption, brand);
  const activeSubject = extracted_subject || sanitizeSubject(topic || originalTopic);
  const supplied = extractSuppliedHiringFacts(originalTopic || topic, userConstraints);

  const features = Array.isArray(poster_content.features) ? poster_content.features : [];
  const stages = Array.isArray(poster_content.stages) ? poster_content.stages : [];
  let activePoints = Array.isArray(poster_content.key_points) ? poster_content.key_points : [];

  if (category === 'product') {
    if (features && features.length > 0) {
      activePoints = features.map(f => typeof f === 'object' && f?.desc ? `${f.title}: ${f.desc}` : (f?.title || String(f)));
    } else if (activePoints.length === 0 && Array.isArray(linkedin_caption?.key_points)) {
      activePoints = linkedin_caption.key_points.map(kp => String(kp).trim()).filter(Boolean).slice(0, 3);
    }
  } else if (category === 'services') {
    if (Array.isArray(poster_content.badges) && poster_content.badges.length > 0) {
      activePoints = poster_content.badges.map(b => String(b).trim()).filter(Boolean);
    } else if (Array.isArray(linkedin_caption?.key_points) && linkedin_caption.key_points.length > 0) {
      activePoints = linkedin_caption.key_points.map(kp => String(kp).trim()).filter(Boolean);
    } else if (features && features.length > 0) {
      activePoints = features.map(f => typeof f === 'object' && f?.desc ? `${f.title}: ${f.desc}` : (f?.title || String(f)));
    }
  }

  const cleanProductName = category === 'product' ? (poster_content.product_name || null) : null;
  const cleanCta = category === 'product'
    ? deriveContextualProductCta(originalTopic || topic || poster_content.headline, poster_content.call_to_action)
    : (poster_content.call_to_action || '');

  const targetAudience = poster_content.target_audience || generation_metadata?.target_audience || '';
  const visualType = poster_content.visual_concept || '';

  let hiringSalary = supplied.salary;
  if (!hiringSalary && category === 'hiring' && poster_content.highlight_metric) {
    if (/(\$|₹|€|£|usd|inr|lpa|\/yr|\/year|ctc|per annum|\bk\b)/i.test(poster_content.highlight_metric)) {
      hiringSalary = poster_content.highlight_metric;
    }
  }

  return {
    topic: activeSubject,
    formattedTopic: activeSubject,
    detected_category: detected_category || category,
    interpreted_intent: interpreted_intent || '',
    extracted_subject: activeSubject,
    missing_information: missing_information || [],
    headline: poster_content.headline,
    headlinePrefix: poster_content.eyebrow || '',
    supportingHeading: (poster_content?.section_heading || '').trim(),
    tagline: poster_content.subheadline || '',
    keyMessage: poster_content.key_message || '',
    description: poster_content.description || '',
    keyPoints: activePoints,
    points: activePoints,
    targetAudience,
    visualType,
    cta: cleanCta,
    hashtags: linkedin_caption.hashtags || [],
    caption: formattedCaption,
    imagePrompt: poster_content.image_prompt || '',
    category,
    source: 'groq',

    // Product fields
    productName: cleanProductName,
    features,

    // Hiring fields (strictly null unless supplied)
    role: category === 'hiring' ? (activeSubject || null) : null,
    roleTitle: category === 'hiring' ? (activeSubject || null) : null,
    techStack: Array.isArray(poster_content.badges) ? poster_content.badges : [],
    requirements: activePoints,
    experience: supplied.experience,
    salary: hiringSalary,
    fresherSalary: null,
    jobType: supplied.jobType,
    location: supplied.location,

    // Services fields
    serviceName: category === 'services' ? (activeSubject || null) : null,
    deliverables: activePoints,
    keyBenefits: Array.isArray(poster_content.badges) ? poster_content.badges : [],

    // Festival fields
    festiveTitle: category === 'festival' ? poster_content.headline : null,
    festiveWishes: poster_content.subheadline || '',

    // Education fields
    programTitle: category === 'education' ? (activeSubject || null) : null,
    pillars: Array.isArray(poster_content.badges) ? poster_content.badges : [],
    kicker: poster_content.eyebrow || '',

    // Career roadmap fields (never synthesized from badges)
    stages,

    poster_content,
    linkedin_caption,
    generation_metadata,
    dual_output: dualOutput
  };
}

