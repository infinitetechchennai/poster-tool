/**
 * Subject-Aware Topic & Role Photograph Selector (Phase 7.2 + Phase 8)
 *
 * Matches photographs strictly to the actual subject or job role using:
 * 1. Explicit user topic / hiring brief & extracted subject / role
 * 2. Generated visual concept & image prompt (from Groq)
 * 3. Generated headline & festive title
 *
 * Strict anti-mismatch policy:
 * - Never matches overly broad words like "business", "technology", "growth", or "innovation".
 * - Role-specific technical/creative disciplines match BEFORE generic hiring/recruitment
 *   so "Hiring Python Developer" gets a developer photo, while "Looking for an HR Executive"
 *   or "Recruitment Services" gets an HR/recruitment photo.
 * - Never silently substitutes an unrelated photograph when no subject matches.
 */

import { LOCAL_AI_FOLDERS } from '../utils/localAiImages';

/**
 * Checks whether a URL points to a real photographic asset (excludes cartoon illustrations and placeholders).
 */
export function isValidRealPhotoUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('/assets/illustrations/') ||
    lower.includes('/illustrations/') ||
    lower.includes('illustration_') ||
    lower.includes('placeholder')
  ) {
    return false;
  }
  return (
    trimmed.startsWith('/images_ai/') ||
    trimmed.startsWith('/assets/generated-images/') ||
    trimmed.startsWith('data:image') ||
    trimmed.startsWith('/api/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
}

/**
 * Specific subject & role rules ordered from specific festivals and disciplines to general HR/recruitment.
 */
const SUBJECT_PHOTO_RULES = [
  // Festivals
  {
    id: 'diwali',
    folderId: 'diwali',
    preferredFile: 'pexels-bhargava-marripati-674798-4094848.jpg',
    pattern: /\b(diwali|deepavali|deepawali|diya|diyas|oil lamps?|rangoli|festival of lights|lakshmi puja)\b/i
  },
  {
    id: 'pongal',
    folderId: 'pongal',
    preferredFile: 'pexels-deepak-ramesha-294760-18906820.jpg',
    pattern: /\b(pongal|sankranti|makar sankranti|harvest festival|thai pongal|sugarcane)\b/i
  },
  {
    id: 'christmas',
    folderId: 'christmas',
    preferredFile: 'pexels-jonathanborba-19375531.jpg',
    pattern: /\b(christmas|xmas|merry christmas|santa|christmas tree|yuletide)\b/i
  },
  {
    id: 'new-year',
    folderId: 'new-year',
    preferredFile: 'pexels-anastasia-shuraeva-6234114.jpg',
    pattern: /(?<!tamil\s)(?<!thai\s)(?<!persian\s)(?<!lunar\s)(?<!chinese\s)(?<!islamic\s)(?<!hindu\s)\b(happy new year|new year'?s|countdown|fireworks|2026|2027)\b/i
  },

  // Specific Job Roles & Technical/Creative Disciplines (checked before generic hiring/recruitment)
  {
    id: 'ui-ux-design',
    folderId: 'marketing',
    preferredFile: 'pexels-mikael-blomkvist-6476585.jpg',
    pattern: /\b(ui\/ux|ui\s*ux|ux\s*designer|ui\s*designer|product\s*designer|figma|wireframe|graphic\s*designer|visual\s*designer)\b/i
  },
  {
    id: 'data-science',
    folderId: 'ai-ml',
    preferredFile: 'pexels-kampus-8204355.jpg',
    pattern: /\b(data\s*scientist|data\s*analyst|data\s*analytics|data\s*engineer|business\s*intelligence)\b/i
  },
  {
    id: 'cloud',
    folderId: 'ai-ml',
    preferredFile: 'pexels-kampus-8204355.jpg',
    pattern: /\b(cloud|devops|kubernetes|k8s|aws|azure|gcp|cloud infrastructure|server migration|cloud computing|multi-cloud|docker)\b/i
  },
  {
    id: 'business-automation',
    folderId: 'ai-ml',
    preferredFile: 'pexels-cottonbro-6153343.jpg',
    pattern: /\b(business\s*automation|workflow\s*automation|process\s*automation|robotic\s*process|rpa|automate\s*workflow|intelligent\s*automation|operational\s*automation)\b/i
  },
  {
    id: 'ecommerce',
    folderId: 'software-dev',
    preferredFile: 'pexels-ketut-subiyanto-4623179.jpg',
    pattern: /\b(e-?commerce|online\s*store|storefront|shopify|woocommerce|digital\s*commerce|retail\s*store\s*development)\b/i
  },
  {
    id: 'ai',
    folderId: 'ai-ml',
    preferredFile: 'pexels-pavel-danilyuk-8439099.jpg',
    pattern: /\b(ai\/ml|ai\s*ml|ai\s*developer|ai\s*developers|ai\s*engineer|ai|artificial intelligence|machine learning|deep learning|neural network|genai|generative ai|llm|gpt|chatbot|chatbots|predictive analytics|computer vision|ai automation|robotics|robot)\b/i
  },
  {
    id: 'software',
    folderId: 'software-dev',
    preferredFile: 'pexels-mikhail-nilov-7988742.jpg',
    pattern: /\b(software development|custom software|software engineering|web development|mobile app development|python developer|java developer|react developer|node\.?js developer|full stack|frontend|backend|coding|programming|developer|developers|fastapi)\b/i
  },
  {
    id: 'marketing',
    folderId: 'marketing',
    preferredFile: 'pexels-kindelmedia-7688102.jpg',
    pattern: /\b(digital marketing|marketing agency|marketing services|marketing strategy|seo|sem|ppc|social media marketing|branding|advertising|paid media|content marketing|email marketing)\b/i
  },
  {
    id: 'hr-recruitment',
    folderId: 'thought-leadership',
    preferredFile: 'pexels-sora-shimazaki-5668879.jpg',
    pattern: /\b(hr\s*executive|hr\s*manager|human\s*resources|talent\s*acquisition|recruit|recruitment|hiring|we'?re hiring|job opening|vacancy|vacancies|interview|onboarding|staffing|hr services)\b/i
  },
  {
    id: 'education',
    folderId: 'thought-leadership',
    preferredFile: 'pexels-lorena-villarreal-546639145-30612691.jpg',
    pattern: /\b(education|training|campus|bootcamp|course|masterclass|academy|curriculum|students|fellowship|admissions|workshop|learning program)\b/i
  },
  {
    id: 'product-launch',
    folderId: 'product-launch',
    preferredFile: 'pexels-cottonbro-6804612.jpg',
    pattern: /\b(product launch|new release|new product|saas launch|app launch|version release|beta launch|unveiling|feature release)\b/i
  },
  {
    id: 'healthcare',
    folderId: 'healthcare',
    preferredFile: '240_F_2095638171_JyodKlKdWmUIqabSpJFIBFRzfmAH73GJ.jpg',
    pattern: /\b(healthcare|medical|hospital|clinic|doctor|patient care|pharma|biotech|clinical|telemedicine|diagnostics)\b/i
  },
  {
    id: 'finance',
    folderId: 'finance',
    preferredFile: 'pexels-rdne-7947637.jpg',
    pattern: /\b(finance|financial|fintech|banking|investment|wealth management|accounting|stock market|trading|capital)\b/i
  },
  {
    id: 'photography',
    folderId: 'marketing',
    preferredFile: 'pexels-mikael-blomkvist-6476585.jpg',
    pattern: /\b(photography|photographer|portrait|photo\s*shoot|camera|studio\s*lighting)\b/i
  },
  {
    id: 'interior-design',
    folderId: 'thought-leadership',
    preferredFile: 'pexels-sora-shimazaki-5668879.jpg',
    pattern: /\b(interior\s*design|architecture|architect|space\s*planning|home\s*decor)\b/i
  },
  {
    id: 'renewable-energy',
    folderId: 'thought-leadership',
    preferredFile: 'pexels-lorena-villarreal-546639145-30612691.jpg',
    pattern: /\b(renewable\s*energy|solar|wind\s*energy|clean\s*energy|green\s*tech|sustainability|sustainable)\b/i
  },
  {
    id: 'general-services',
    folderId: 'software-dev',
    preferredFile: 'pexels-mikhail-nilov-7988742.jpg',
    pattern: /\b(consulting|digital\s*transformation|enterprise\s*solutions|it\s*services|services|solutions|agency)\b/i
  }
];

function matchSubjectRule(query) {
  if (!query || typeof query !== 'string') return null;
  const clean = query.trim();
  if (!clean) return null;
  for (const rule of SUBJECT_PHOTO_RULES) {
    if (rule.pattern.test(clean)) {
      return rule;
    }
  }
  return null;
}

function matchSemanticFilename(query) {
  if (!query || typeof query !== 'string') return null;
  const tokens = query.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (tokens.length === 0) return null;
  const tokenSet = new Set(tokens);
  for (const folder of LOCAL_AI_FOLDERS) {
    if (!Array.isArray(folder.files)) continue;
    for (let i = 0; i < folder.files.length; i++) {
      const stem = folder.files[i].name.replace(/\.[^.]+$/, '').toLowerCase();
      if (stem.startsWith('pexels-') || /^\d+_f_/.test(stem)) continue;
      const stemParts = stem.split(/[-_\s]+/).filter(p => p.length >= 3);
      if (stemParts.some(p => tokenSet.has(p))) {
        return {
          matched: true,
          subjectId: `manifest-file-${stem}`,
          url: folder.files[i].url,
          folder,
          index: i,
          total: folder.files.length,
          source: 'manifest-filename'
        };
      }
    }
  }
  return null;
}

function buildMatchResult(rule, sourceStage) {
  const folder = LOCAL_AI_FOLDERS.find(f => f.id === rule.folderId);
  if (!folder || !Array.isArray(folder.files) || folder.files.length === 0) {
    return null;
  }

  let idx = 0;
  if (rule.preferredFile) {
    const foundIdx = folder.files.findIndex(f => f.name === rule.preferredFile);
    if (foundIdx >= 0) idx = foundIdx;
  }

  return {
    matched: true,
    subjectId: rule.id,
    url: folder.files[idx].url,
    folder,
    index: idx,
    total: folder.files.length,
    source: sourceStage
  };
}

/**
 * Selects a subject/role-matched photograph using topic, role, category, visual concept,
 * image prompt, and headline.
 * Never silently falls back to an unrelated photograph when unmatched.
 */
export function selectTopicPhoto({
  topic = '',
  category = '',
  post = null,
  previousImageUrl = null
} = {}) {
  if (post?.uploadedImage && isValidRealPhotoUrl(post.uploadedImage)) {
    return {
      matched: true,
      subjectId: 'user-upload',
      url: post.uploadedImage,
      folder: post.localFolder || null,
      index: post.localImageIndex ?? 0,
      total: post.localTotalImages ?? 0,
      source: 'uploaded'
    };
  }

  const catLower = String(category || post?.detected_category || post?.category || '').toLowerCase();
  const isFestivalCategory = catLower === 'festival';
  const FESTIVAL_RULE_IDS = new Set(['diwali', 'pongal', 'christmas', 'new-year']);

  // Stage A: Explicit user topic, role, extracted subject, & LLM image keyword (highest priority)
  const primarySubjectText = [
    topic,
    post?.role,
    post?.roleTitle,
    post?.topic,
    post?.extracted_subject,
    post?.image_keyword,
    post?.suggested_asset_label,
    post?.poster_content?.primary_subject
  ]
    .filter(Boolean)
    .join(' ');

  const stemMatch = matchSemanticFilename(primarySubjectText);
  if (stemMatch) return stemMatch;

  const ruleA = matchSubjectRule(primarySubjectText);
  if (ruleA && (!isFestivalCategory || FESTIVAL_RULE_IDS.has(ruleA.id))) {
    const res = buildMatchResult(ruleA, 'topic');
    if (res) return res;
  }

  // Stage B: Generated visual concept & image prompt (from Groq)
  // Skip for festivals so descriptive words like "lamp", "rangoli", or "digital" don't misroute Onam/Holi to Diwali/tech photos.
  const visualConceptText = [
    post?.visualType,
    post?.imagePrompt,
    post?.poster_content?.visual_concept,
    post?.poster_content?.image_prompt
  ]
    .filter(Boolean)
    .join(' ');

  if (!isFestivalCategory) {
    const ruleB = matchSubjectRule(visualConceptText);
    if (ruleB) {
      const res = buildMatchResult(ruleB, 'visual-concept');
      if (res) return res;
    }
  }

  // Stage C: Generated headline / festive title / eyebrow
  const headlineText = [
    post?.headline,
    post?.festiveTitle,
    post?.headlinePrefix,
    post?.title
  ]
    .filter(Boolean)
    .join(' ');

  const ruleC = matchSubjectRule(headlineText);
  if (ruleC && (!isFestivalCategory || FESTIVAL_RULE_IDS.has(ruleC.id))) {
    const res = buildMatchResult(ruleC, 'headline');
    if (res) return res;
  }

  // Festivals without a dedicated local photo must use the universal cultural vector renderer instead of unrelated stock/festival photos.
  if (isFestivalCategory) {
    return {
      matched: false,
      subjectId: null,
      url: null,
      folder: null,
      index: 0,
      total: 0,
      source: 'festival-vector-fallback'
    };
  }

  // Stage D: Broad Semantic Intent & Category Mapping (prevents carrying stale unrelated photos across topics)
  const allSemanticText = `${primarySubjectText} ${visualConceptText} ${headlineText}`.toLowerCase();

  let fallbackRule = null;
  if (catLower === 'career-roadmap' || /\b(engineer|engineering|database|deadlock|debugging|server|system|network|security|cyber|architecture|api|code|monolith|embedded|mechanical|electrical)\b/i.test(allSemanticText)) {
    fallbackRule = { id: 'broad-engineering', folderId: 'software-dev', preferredFile: 'pexels-mikhail-nilov-7988742.jpg' };
  } else if (/\b(pricing|cost|budget|commercial|roi|revenue|sales)\b/i.test(allSemanticText)) {
    fallbackRule = { id: 'broad-commercial', folderId: 'finance', preferredFile: 'pexels-rdne-7947637.jpg' };
  } else if (catLower === 'product') {
    fallbackRule = { id: 'broad-product', folderId: 'product-launch', preferredFile: 'pexels-cottonbro-6804612.jpg' };
  } else if (catLower === 'knowledge' || catLower === 'education' || catLower === 'hiring' || catLower === 'services') {
    fallbackRule = { id: 'broad-corporate', folderId: 'thought-leadership', preferredFile: 'pexels-sora-shimazaki-5668879.jpg' };
  }

  if (fallbackRule) {
    const res = buildMatchResult(fallbackRule, 'category-intent');
    if (res) return res;
  }

  // Unmatched -> retain previous image ONLY if it isn't from an incompatible festival/unrelated context
  const prevUrl = isValidRealPhotoUrl(previousImageUrl)
    ? previousImageUrl
    : (isValidRealPhotoUrl(post?.imageUrl) ? post.imageUrl : null);
  const isStaleFestival = prevUrl && /diwali|pongal|christmas|new year/i.test(prevUrl) && catLower !== 'festival';
  const retainedUrl = isStaleFestival ? null : prevUrl;

  return {
    matched: false,
    subjectId: null,
    url: retainedUrl,
    folder: isStaleFestival ? null : (post?.localFolder || null),
    index: isStaleFestival ? 0 : (post?.localImageIndex ?? 0),
    total: isStaleFestival ? 0 : (post?.localTotalImages ?? 0),
    source: isStaleFestival ? 'cleared-stale' : 'retained'
  };
}

/**
 * Cycles to the next/previous photo strictly inside the active matched folder.
 */
export function cyclePhotoInFolder(post, direction = 1) {
  const folder = post?.localFolder;
  if (folder && Array.isArray(folder.files) && folder.files.length > 0) {
    const len = folder.files.length;
    const currentIdx = Number.isFinite(post?.localImageIndex) ? post.localImageIndex : 0;
    const nextIdx = ((currentIdx + direction) % len + len) % len;
    return {
      folder,
      image: folder.files[nextIdx],
      index: nextIdx,
      total: len
    };
  }

  const match = selectTopicPhoto({
    topic: post?.role || post?.topic || post?.headline || '',
    category: post?.category || '',
    post
  });
  if (match.matched && match.folder && match.folder.files.length > 0) {
    const len = match.folder.files.length;
    const nextIdx = ((match.index + direction) % len + len) % len;
    return {
      folder: match.folder,
      image: match.folder.files[nextIdx],
      index: nextIdx,
      total: len
    };
  }
  return null;
}

/**
 * Generates a festival-specific illustration via backend Pollinations endpoint
 * when no dedicated local festival photo folder exists.
 * Never returns unrelated stock or corporate fallback images.
 */
export async function generateFestivalVisualUrl(post = {}, topic = '') {
  const basePrompt = String(
    post?.imagePrompt ||
    post?.poster_content?.image_prompt ||
    post?.visualType ||
    post?.poster_content?.visual_concept ||
    topic ||
    post?.headline ||
    ''
  ).trim();
  if (!basePrompt) return null;

  const cleanTopic = String(topic || post?.topic || post?.headline || '').trim();
  const prompt = `${basePrompt}. Authentic cultural celebration scene for ${cleanTopic}, vibrant rich colors, clean full-bleed edge-to-edge composition, strictly textless, zero typography, zero letters, zero numbers, zero logos, zero badges, zero seals`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const res = await fetch('/api/pollinations/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        width: 768,
        height: 768
      }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if ((data?.status === 'generated_success' || data?.status === 'cached_success') && data?.image_url) {
      return data.image_url;
    }
  } catch (err) {
    console.warn('Festival visual generation skipped:', err?.message || err);
  }
  return null;
}
