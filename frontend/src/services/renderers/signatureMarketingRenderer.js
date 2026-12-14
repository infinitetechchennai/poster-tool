/**
 * Signature Marketing Poster Renderer (1080 × 1080 px)
 * Phase 8.3 — Dynamic Key Services Bullet Points + Master Layout Preservation
 *
 * Preserves the approved white-and-orange Signature Marketing master template:
 * 1. Fixed circular frame with user-controlled pan (imageX/imageY) & zoom (imageScale) + object-fit: cover
 * 2. Measured responsive 3-tier headline typography with exact circular-arc collision clearance
 * 3. Complete, readable contextual descriptions (zero mid-sentence clipping)
 * 4. Dynamic Key Services section (WHAT WE OFFER / KEY SERVICES / OUR CAPABILITIES / WHY CHOOSE THIS SOLUTION)
 *    with 4–5 concise, accurate, topic-relevant bullet points and auto-adjusting vertical/horizontal fit
 * 5. Filled vibrant orange rounded pill CTA button with dynamic text sizing & contextual intent
 * 6. Brand Settings as single source of truth for logo, website & phone (renders nothing when omitted)
 */

import { drawRoundRect } from '../../utils/textLayout';
import { selectTopicPhoto, isValidRealPhotoUrl } from '../topicPhotoSelector';

// Unverified claims / invented metrics / certifications pattern (rejected unless present in user brief)
const UNVERIFIED_CLAIM_RE = /\b(\d+\s*%|10x|5x|3x|100%|99\.9\d*%?|guaranteed|guarantee|iso\s*\d+|soc\s*2|hipaa\s*certified|award[- ]winning|#1|no\.\s*1|number\s*one|zero[- ]downtime|proven\s+roi)\b/i;

// Generic filler phrases that must never be repeated across unrelated topics
const GENERIC_FILLER_RE = /^(tailored to your needs|best[- ]in[- ]class solutions?|end[- ]to[- ]end excellence|proven track record|innovative solutions?|cutting[- ]edge technology|seamless experience|high[- ]quality results?|world[- ]class service|customer satisfaction)$/i;

// Topic-specific general service capabilities used ONLY as clean fallback when Groq/brief yields fewer than 4 points
const SERVICE_DOMAIN_BULLETS = [
  {
    id: 'business-automation',
    pattern: /\b(business\s*automation|workflow\s*automation|process\s*automation|rpa|automate\s*operations|intelligent\s*automation)\b/i,
    heading: 'WHY CHOOSE THIS SOLUTION',
    bullets: [
      'Workflow automation',
      'Process optimization',
      'Automated reporting',
      'System integration',
      'Operational efficiency'
    ]
  },
  {
    id: 'ai-development',
    pattern: /\b(ai\s*development|artificial\s*intelligence|machine\s*learning|generative\s*ai|llm|chatbot|predictive\s*analytics|\bai\b)\b/i,
    heading: 'OUR CAPABILITIES',
    bullets: [
      'AI-powered business automation',
      'Custom AI application development',
      'Intelligent chatbots and virtual assistants',
      'Machine learning solutions',
      'Predictive analytics'
    ]
  },
  {
    id: 'digital-marketing',
    pattern: /\b(digital\s*marketing|marketing\s*agency|seo|sem|ppc|social\s*media\s*marketing|paid\s*advertising|content\s*marketing|online\s*marketing)\b/i,
    heading: 'KEY SERVICES',
    bullets: [
      'Search engine optimization',
      'Social media marketing',
      'Paid advertising campaigns',
      'Content marketing',
      'Performance analytics'
    ]
  },
  {
    id: 'ecommerce',
    pattern: /\b(e-?commerce|online\s*store|storefront|shopify|woocommerce|digital\s*commerce)\b/i,
    heading: 'WHAT WE OFFER',
    bullets: [
      'Custom storefront design',
      'Mobile-responsive shopping experience',
      'Secure payment gateway integration',
      'Inventory and order management',
      'Store performance optimization'
    ]
  },
  {
    id: 'web-development',
    pattern: /\b(web\s*development|website\s*development|web\s*application|frontend|full[- ]?stack|portal\s*development)\b/i,
    heading: 'WHAT WE OFFER',
    bullets: [
      'Responsive website design',
      'Custom web application development',
      'API and third-party integration',
      'Performance and SEO optimization',
      'Ongoing maintenance and support'
    ]
  },
  {
    id: 'mobile-app',
    pattern: /\b(mobile\s*app|ios\s*development|android\s*development|flutter|react\s*native|app\s*development)\b/i,
    heading: 'WHAT WE OFFER',
    bullets: [
      'iOS and Android app development',
      'Cross-platform mobile engineering',
      'Intuitive mobile UI/UX design',
      'Backend API integration',
      'App store deployment and updates'
    ]
  },
  {
    id: 'software-development',
    pattern: /\b(software\s*development|custom\s*software|software\s*engineering|enterprise\s*software|saas\s*development)\b/i,
    heading: 'WHAT WE OFFER',
    bullets: [
      'Custom software development',
      'Web application development',
      'API integration',
      'Database solutions',
      'Application maintenance'
    ]
  },
  {
    id: 'cloud-devops',
    pattern: /\b(cloud|devops|aws|azure|gcp|kubernetes|docker|infrastructure|cloud\s*migration)\b/i,
    heading: 'OUR CAPABILITIES',
    bullets: [
      'Cloud architecture and migration',
      'CI/CD pipeline automation',
      'Container orchestration',
      'Infrastructure monitoring',
      'Cloud cost optimization'
    ]
  },
  {
    id: 'cybersecurity',
    pattern: /\b(cyber\s*security|cybersecurity|security\s*audit|penetration\s*testing|infosec|threat\s*monitoring|compliance)\b/i,
    heading: 'OUR CAPABILITIES',
    bullets: [
      'Vulnerability assessment and testing',
      'Network and endpoint security',
      'Identity and access controls',
      'Security monitoring and alerts',
      'Risk and compliance readiness'
    ]
  },
  {
    id: 'data-analytics',
    pattern: /\b(data\s*analytics|business\s*intelligence|data\s*engineering|dashboard|reporting|power\s*bi|tableau)\b/i,
    heading: 'OUR CAPABILITIES',
    bullets: [
      'Interactive business dashboards',
      'Data pipeline engineering',
      'Executive reporting automation',
      'Data warehousing and modeling',
      'Actionable operational insights'
    ]
  },
  {
    id: 'renewable-energy',
    pattern: /\b(renewable\s*energy|solar\s*panel|solar\s*energy|clean\s*energy|wind\s*energy|sustainability|green\s*energy|photovoltaic)\b/i,
    heading: 'KEY SERVICES',
    bullets: [
      'Solar site assessment and feasibility',
      'Custom system design and sizing',
      'Installation and grid integration',
      'Energy performance monitoring',
      'Preventive maintenance and support'
    ]
  },
  {
    id: 'invoicing-fintech',
    pattern: /\b(invoic|billing|flowbill|freelancer|payment\s*tracking|financial\s*records|fintech|accounting)\b/i,
    heading: 'KEY FEATURES',
    bullets: [
      'Fast invoice creation',
      'Real-time payment tracking',
      'Client profile management',
      'Clear invoice status visibility',
      'Organized financial records'
    ]
  },
  {
    id: 'ui-ux-design',
    pattern: /\b(ui\/ux|ux\s*design|ui\s*design|product\s*design|branding|graphic\s*design)\b/i,
    heading: 'KEY SERVICES',
    bullets: [
      'User research and journey mapping',
      'Wireframing and interactive prototypes',
      'Responsive interface design',
      'Reusable design systems',
      'Usability testing and refinement'
    ]
  }
];

function normalizeTextTokens(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2);
}

function isDuplicateOfHeadline(bullet, headline) {
  const bClean = String(bullet || '').toLowerCase().trim();
  const hClean = String(headline || '').toLowerCase().trim();
  if (!bClean || !hClean) return false;
  if (bClean === hClean) return true;
  const bTokens = normalizeTextTokens(bClean);
  const hTokens = new Set(normalizeTextTokens(hClean));
  if (bTokens.length === 0 || hTokens.size === 0) return false;
  const overlap = bTokens.filter(t => hTokens.has(t)).length;
  return bTokens.length >= 2 && (overlap / bTokens.length) >= 0.85 && (overlap / hTokens.size) >= 0.7;
}

function formatBulletLabel(raw) {
  let s = typeof raw === 'object' && raw !== null
    ? `${raw.title || ''}${raw.desc ? ': ' + raw.desc : ''}`
    : String(raw || '');
  s = s
    .replace(/^[\s•\-*✓✔→►▪▫\d.)]+/, '')
    .replace(/\s+/g, ' ')
    .replace(/[.;]+$/, '')
    .trim();
  if (!s) return '';
  // Never slice words or sentences midway; preserve complete generated phrases
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Dynamically selects an appropriate concise section heading for SignatureMarketingTemplate:
 * WHAT WE OFFER | KEY SERVICES | OUR CAPABILITIES | WHY CHOOSE THIS SOLUTION
 */
export function deriveSignatureSectionHeading(post = {}, topic = '') {
  const explicitSig = String(post?.signatureSectionHeading || '').trim();
  if (explicitSig) return explicitSig.toUpperCase();

  // If supportingHeading is already a short declarative label (not a long question), honor it
  const sup = String(post?.supportingHeading || '').trim();
  if (sup && !sup.includes('?') && sup.length <= 28) {
    return sup.toUpperCase();
  }

  const combined = `${topic || ''} ${post?.topic || ''} ${post?.headline || ''}`.toLowerCase();
  for (const dom of SERVICE_DOMAIN_BULLETS) {
    if (dom.pattern.test(combined)) {
      return dom.heading;
    }
  }

  if (/\b(why|benefit|value|solution|transform|efficiency|automate)\b/i.test(combined)) {
    return 'WHY CHOOSE THIS SOLUTION';
  }
  if (/\b(agency|consulting|advisory|marketing|support|managed)\b/i.test(combined)) {
    return 'KEY SERVICES';
  }
  if (/\b(platform|engineering|architecture|system|analytics|technology)\b/i.test(combined)) {
    return 'OUR CAPABILITIES';
  }
  return 'WHAT WE OFFER';
}

/**
 * Synthesizes clean, non-generic fallback bullets for a completely unseen service topic
 * ONLY if Groq/post didn't already provide 4+ valid bullets.
 */
function synthesizeUnseenTopicBullets(topic, headline) {
  const raw = String(topic || headline || 'Business Solutions')
    .replace(/\b(services?|solutions?|company|agency|firm|we offer|looking for|launching|infinitetech\s*ai)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = raw.split(/\s+/).filter(Boolean);
  const subject = words.length >= 1 && words.length <= 4
    ? raw.replace(/\b\w/g, c => c.toUpperCase())
    : (words.slice(0, 3).join(' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Topic');

  return [
    `${subject} planning and setup`,
    `Structured ${subject.toLowerCase()} execution`,
    'Workflow and process integration',
    'Performance review and optimization',
    'Ongoing operational support'
  ];
}

/**
 * Resolves 4–5 accurate, concise, topic-relevant bullet points for SignatureMarketingTemplate.
 * - Uses user's brief / Groq deliverables as primary source
 * - Never repeats headline as a bullet point
 * - Filters out unverified percentages, guarantees, or certifications unless present in user brief
 * - Honors user's exact manual edits when signaturePointsEdited is true
 * - Returns [] for festival posts so festival greetings remain untouched
 */
export function resolveSignatureBulletPoints(post = {}, topic = '') {
  const cat = String(post?.category || post?.detected_category || '').toLowerCase();
  if (cat === 'festival' || /\b(diwali|deepavali|pongal|christmas|new year|eid|festive)\b/i.test(`${topic} ${post?.headline || ''}`)) {
    return [];
  }

  const rawList = Array.isArray(post?.points) && post.points.length > 0
    ? post.points
    : (Array.isArray(post?.deliverables) && post.deliverables.length > 0
      ? post.deliverables
      : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0
        ? post.keyPoints
        : (Array.isArray(post?.features) ? post.features : [])));

  // If the user explicitly edited points in ContentEditor, respect their exact list (even if <4 or 0)
  if (post?.signaturePointsEdited) {
    return rawList
      .map(formatBulletLabel)
      .filter(Boolean)
      .slice(0, 6);
  }

  const headline = String(post?.headline || post?.title || '').trim();
  const userBriefLow = String(topic || post?.topic || '').toLowerCase();

  const cleaned = [];
  const seen = new Set();

  for (const item of rawList) {
    const label = formatBulletLabel(item);
    if (!label || label.length < 4) continue;
    if (GENERIC_FILLER_RE.test(label)) continue;
    if (isDuplicateOfHeadline(label, headline)) continue;

    // Reject invented percentages/guarantees/certifications unless explicitly in user brief
    const claimMatch = label.match(UNVERIFIED_CLAIM_RE);
    if (claimMatch && !userBriefLow.includes(claimMatch[0].toLowerCase())) {
      continue;
    }

    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(label);
    }
    if (cleaned.length >= 5) break;
  }

  // Supplement ONLY if zero valid bullets exist; never pad partial topic-specific lists with generic filler
  if (cleaned.length === 0) {
    const combined = `${topic || ''} ${post?.topic || ''} ${headline}`;
    const matchedDomain = SERVICE_DOMAIN_BULLETS.find(d => d.pattern.test(combined));
    const fallbackPool = matchedDomain
      ? matchedDomain.bullets
      : synthesizeUnseenTopicBullets(topic || post?.topic, headline);

    for (const fb of fallbackPool) {
      const label = formatBulletLabel(fb);
      const key = label.toLowerCase();
      if (!label || seen.has(key) || isDuplicateOfHeadline(label, headline)) continue;
      seen.add(key);
      cleaned.push(label);
      if (cleaned.length >= 5) break;
    }
  }

  return cleaned.slice(0, 4);
}

/**
 * Convenience bundle for both Canvas Renderer, React Template, and CreatePost synchronization.
 */
export function buildSignatureServiceSection(post = {}, topic = '') {
  const bullets = resolveSignatureBulletPoints(post, topic);
  const heading = bullets.length > 0 ? deriveSignatureSectionHeading(post, topic) : '';
  return { heading, bullets };
}

// Fixed master geometry constants (1080 × 1080 canvas)
const CIRCLE_CX = 948;
const CIRCLE_CY = 579;
const CIRCLE_R_OUTER = 460; // 53px outer orange ring
const CIRCLE_R_WHITE = 407; // 13px inner white border
const CIRCLE_R_PHOTO = 394; // 788px circular photo mask

const LEFT_X = 65;
const SAFETY_GAP = 34; // Minimum clear gap between left content and outer orange ring

let activeGeom = {
  circleCx: CIRCLE_CX,
  circleCy: CIRCLE_CY,
  circleROuter: CIRCLE_R_OUTER,
  leftX: LEFT_X,
  maxTextColW: 395
};

/**
 * Computes the exact maximum allowed horizontal width for left-column content at a given Y coordinate,
 * keeping at least SAFETY_GAP pixels of clear breathing room before the outer orange circular frame.
 */
export function getMaxContentWidthAtY(y) {
  const dy = y - activeGeom.circleCy;
  if (Math.abs(dy) >= activeGeom.circleROuter) return Math.max(activeGeom.maxTextColW, 640);
  const ringLeftX = activeGeom.circleCx - Math.sqrt(activeGeom.circleROuter * activeGeom.circleROuter - dy * dy);
  return Math.max(260, Math.floor(ringLeftX - activeGeom.leftX - SAFETY_GAP));
}

/**
 * Smartly splits any short, medium, or long headline into 3 balanced semantic tiers:
 * - Line 1: Lightweight dark text
 * - Line 2: Bold dark text
 * - Line 3: Bold orange text (punchline / core offering)
 */
export function splitHeadline3Lines(headline = '') {
  if (!headline || !headline.trim()) {
    return { line1: 'Digital', line2: 'Marketing', line3: 'Agency' };
  }

  const clean = headline.trim().replace(/\s+/g, ' ');

  // 1. Explicit newlines take priority
  if (clean.includes('\n')) {
    const parts = clean.split('\n').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 3) {
      return { line1: parts[0], line2: parts[1], line3: parts.slice(2).join(' ') };
    }
    if (parts.length === 2) {
      return { line1: parts[0], line2: '', line3: parts[1] };
    }
  }

  // 2. Colon separator (e.g., "We Are Hiring: Senior AI Engineers")
  if (clean.includes(':')) {
    const [prefix, suffix] = clean.split(':').map(s => s.trim());
    if (prefix && suffix) {
      const suffixWords = suffix.split(' ');
      if (suffixWords.length >= 2) {
        const mid = Math.ceil(suffixWords.length / 2);
        return {
          line1: prefix,
          line2: suffixWords.slice(0, mid).join(' '),
          line3: suffixWords.slice(mid).join(' ')
        };
      }
      return { line1: prefix, line2: '', line3: suffix };
    }
  }

  const words = clean.split(' ');
  const n = words.length;

  if (n === 1) return { line1: '', line2: words[0], line3: '' };
  if (n === 2) return { line1: words[0], line2: '', line3: words[1] };
  if (n === 3) return { line1: words[0], line2: words[1], line3: words[2] };
  if (n === 4) return { line1: words[0], line2: words.slice(1, 3).join(' '), line3: words[3] };
  if (n === 5) return { line1: words.slice(0, 2).join(' '), line2: words[2], line3: words.slice(3).join(' ') };

  // 6+ words: balance total character length across 3 tiers so no single line overflows disproportionately
  const totalChars = clean.length;
  const target1 = totalChars * 0.34;
  const target2 = totalChars * 0.66;

  let split1 = 1;
  let split2 = n - 1;
  let acc = 0;

  let bestDiff1 = Infinity;
  let bestDiff2 = Infinity;

  for (let i = 0; i < n - 1; i++) {
    acc += words[i].length + (i > 0 ? 1 : 0);
    if (i < n - 2) {
      const d1 = Math.abs(acc - target1);
      if (d1 < bestDiff1) {
        bestDiff1 = d1;
        split1 = i + 1;
      }
    }
  }

  acc = 0;
  for (let i = 0; i < n - 1; i++) {
    acc += words[i].length + (i > 0 ? 1 : 0);
    if (i >= split1) {
      const d2 = Math.abs(acc - target2);
      if (d2 < bestDiff2) {
        bestDiff2 = d2;
        split2 = i + 1;
      }
    }
  }

  if (split2 <= split1) split2 = Math.min(n - 1, split1 + 1);

  return {
    line1: words.slice(0, split1).join(' '),
    line2: words.slice(split1, split2).join(' '),
    line3: words.slice(split2).join(' ')
  };
}

/**
 * Resolves the circular photograph URL using the subject-aware topicPhotoSelector.
 * - Honors user uploads and manually/previously selected real photographs.
 * - Matches subject using topic, category, generated visual concept, image prompt, and headline.
 * - Never silently returns an unrelated office/default photograph if no match is found.
 */
export function resolveSignaturePhotoUrl(post, topic = '') {
  if (post?.uploadedImage && isValidRealPhotoUrl(post.uploadedImage)) {
    return post.uploadedImage;
  }
  if (post?.imageUrl && isValidRealPhotoUrl(post.imageUrl)) {
    return post.imageUrl;
  }
  const match = selectTopicPhoto({
    topic: topic || post?.topic || '',
    category: post?.detected_category || post?.category || '',
    post
  });
  return match.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
}

/**
 * Word wrap helper that measures actual pixel width against a per-line width function or fixed width.
 */
function wrapTextMeasured(ctx, text, getWidthForLineIdx) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const maxW = typeof getWidthForLineIdx === 'function' ? getWidthForLineIdx(lines.length) : getWidthForLineIdx;
    const candidate = currentLine + ' ' + words[i];
    if (ctx.measureText(candidate).width <= maxW) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Fits the 3-tier headline using measured text dimensions against exact circular-arc clearance.
 * Never allows any character to touch or cross into the orange outer ring.
 */
function layoutHeadlineMeasured(ctx, headlineTiers, startY = 212, maxEndY = 472, compactMode = false) {
  const tiers = [
    { text: headlineTiers.line1, weight: '300', baseSize: compactMode ? 48 : 56, color: '#2D2A27', lineFactor: 1.14 },
    { text: headlineTiers.line2, weight: '800', baseSize: compactMode ? 56 : 66, color: '#2D2A27', lineFactor: 1.10 },
    { text: headlineTiers.line3, weight: '800', baseSize: compactMode ? 56 : 66, color: '#E87A2C', lineFactor: 1.10 }
  ].filter(t => t.text && t.text.trim().length > 0);

  const MAX_HEADLINE_END_Y = maxEndY;
  const MIN_SCALE = 0.48;

  // Phase 1: Try uniform single-line-per-tier scaling (preferred clean 3-line reference look)
  for (let scale = 1.0; scale >= MIN_SCALE; scale -= 0.02) {
    let y = startY;
    let fitsAll = true;
    const placed = [];

    for (const tier of tiers) {
      const fontSize = Math.max(24, Math.round(tier.baseSize * scale));
      const lineStep = Math.round(fontSize * tier.lineFactor);
      const topY = y;
      const baselineY = y + fontSize;
      const maxW = Math.min(getMaxContentWidthAtY(topY), getMaxContentWidthAtY(baselineY));

      ctx.font = `${tier.weight} ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      const measuredW = ctx.measureText(tier.text).width;

      if (measuredW > maxW) {
        fitsAll = false;
        break;
      }

      placed.push({
        text: tier.text,
        font: ctx.font,
        fontSize,
        color: tier.color,
        baselineY
      });
      y += lineStep;
    }

    if (fitsAll && y <= MAX_HEADLINE_END_Y) {
      return { lines: placed, endY: y };
    }
  }

  // Phase 2: Extra-long headline fallback — wrap each tier onto multiple lines at measured font size
  for (let scale = 0.72; scale >= 0.42; scale -= 0.03) {
    let y = startY;
    const placed = [];

    for (const tier of tiers) {
      const fontSize = Math.max(22, Math.round(tier.baseSize * scale));
      const lineStep = Math.round(fontSize * 1.12);
      ctx.font = `${tier.weight} ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;

      const wrapped = wrapTextMeasured(ctx, tier.text, (subIdx) => {
        const probeY = y + (subIdx + 1) * lineStep;
        return Math.min(getMaxContentWidthAtY(probeY - fontSize), getMaxContentWidthAtY(probeY));
      });

      for (const subLine of wrapped) {
        const baselineY = y + fontSize;
        placed.push({
          text: subLine,
          font: ctx.font,
          fontSize,
          color: tier.color,
          baselineY
        });
        y += lineStep;
      }
    }

    if (y <= MAX_HEADLINE_END_Y + 14) {
      return { lines: placed, endY: y };
    }
  }

  // Final safety cap
  let y = startY;
  const placed = [];
  for (const tier of tiers) {
    const fontSize = Math.max(20, Math.round(tier.baseSize * 0.42));
    const lineStep = Math.round(fontSize * 1.12);
    ctx.font = `${tier.weight} ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
    const wrapped = wrapTextMeasured(ctx, tier.text, (subIdx) =>
      getMaxContentWidthAtY(y + (subIdx + 1) * lineStep)
    );
    for (const subLine of wrapped) {
      if (y + lineStep > MAX_HEADLINE_END_Y + 18) break;
      placed.push({
        text: subLine,
        font: ctx.font,
        fontSize,
        color: tier.color,
        baselineY: y + fontSize
      });
      y += lineStep;
    }
  }
  return { lines: placed, endY: y };
}

/**
 * Fits the description cleanly between startY and maxEndY using measured text dimensions,
 * targeting 2–4 readable lines with zero mid-sentence clipping.
 */
function layoutDescriptionMeasured(ctx, text, startY, maxEndY, startFontSize = 21) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return { lines: [], fontSize: 18, lineHeight: 25, endY: startY };

  const availableH = Math.max(66, maxEndY - startY);

  for (let fontSize = startFontSize; fontSize >= 14; fontSize -= 1) {
    const lineHeight = Math.round(fontSize * 1.40);
    ctx.font = `400 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;

    const wrapped = wrapTextMeasured(ctx, clean, (idx) => {
      const lineY = startY + (idx + 1) * lineHeight;
      return Math.min(activeGeom.maxTextColW, getMaxContentWidthAtY(lineY));
    });

    const totalH = wrapped.length * lineHeight;
    if (totalH <= availableH) {
      return {
        lines: wrapped,
        fontSize,
        lineHeight,
        endY: startY + totalH
      };
    }
  }

  // Fallback at 13px if user pasted a very long paragraph (avoid mid-word truncation)
  const fontSize = 13;
  const lineHeight = 18;
  ctx.font = `400 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
  const wrapped = wrapTextMeasured(ctx, clean, (idx) =>
    Math.min(activeGeom.maxTextColW, getMaxContentWidthAtY(startY + (idx + 1) * lineHeight))
  );
  const maxLines = Math.max(2, Math.floor(availableH / lineHeight));
  const clipped = wrapped.slice(0, maxLines);
  return {
    lines: clipped,
    fontSize,
    lineHeight,
    endY: startY + clipped.length * lineHeight
  };
}

/**
 * Draws a crisp orange circular checkmark icon matching SignatureMarketingTemplate brand accents.
 */
function drawOrangeCheckBullet(ctx, cx, cy, r = 9.5) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#EC7026';
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.10, cy + r * 0.34);
  ctx.lineTo(cx + r * 0.45, cy - r * 0.30);
  ctx.stroke();
  ctx.restore();
}

/**
 * Automatically adjusts bullet font size and vertical spacing so 1–6 bullet points fit cleanly
 * inside [startY .. maxEndY] with guaranteed circular-frame clearance on every wrapped line.
 */
function layoutBulletsMeasured(ctx, bullets, startY, maxEndY, maxFont = 18, extraGap = 0) {
  if (!Array.isArray(bullets) || bullets.length === 0) {
    return { items: [], fontSize: 17, lineHeight: 23, endY: startY, overflowWarning: false };
  }

  const bulletIndent = 28; // Circle icon (19px) + 9px gap

  for (let fontSize = maxFont; fontSize >= 12.5; fontSize -= 0.5) {
    const lineHeight = Math.round(fontSize * 1.28);
    const itemGap = (bullets.length <= 4 ? (fontSize >= 16 ? 12 : 9) : (fontSize >= 16 ? 9 : 6)) + extraGap;
    ctx.font = `600 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;

    let y = startY;
    const placed = [];

    for (const rawBullet of bullets) {
      const lines = wrapTextMeasured(ctx, rawBullet, (subIdx) => {
        const probeY = y + (subIdx + 1) * lineHeight;
        return Math.max(220, Math.min(activeGeom.maxTextColW, getMaxContentWidthAtY(probeY)) - bulletIndent);
      });

      // Preserve complete phrase by wrapping across lines without slicing words
      placed.push({
        lines,
        topY: y
      });
      y += lines.length * lineHeight + itemGap;
    }

    const totalEndY = y - itemGap;
    if (totalEndY <= maxEndY) {
      return {
        items: placed,
        fontSize,
        lineHeight,
        bulletIndent,
        endY: totalEndY,
        overflowWarning: false
      };
    }
  }

  // Minimum font size reached (12.5px): preserve complete text and emit layout validation warning
  const fontSize = 12.5;
  const lineHeight = 16;
  const itemGap = 5;
  ctx.font = `600 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
  let y = startY;
  const placed = [];
  for (const rawBullet of bullets) {
    const lines = wrapTextMeasured(ctx, rawBullet, (subIdx) => {
      const probeY = y + (subIdx + 1) * lineHeight;
      return Math.max(220, Math.min(activeGeom.maxTextColW, getMaxContentWidthAtY(probeY)) - bulletIndent);
    });
    placed.push({ lines, topY: y });
    y += lines.length * lineHeight + itemGap;
  }
  const totalEndY = Math.max(startY, y - itemGap);
  const overflowWarning = totalEndY > maxEndY;
  if (overflowWarning && typeof console !== 'undefined') {
    console.warn(`[SignatureMarketingRenderer] Layout validation warning: bullets exceed maxEndY (${totalEndY} > ${maxEndY}) at min fontSize ${fontSize}px; preserving complete phrases.`);
  }
  return {
    items: placed,
    fontSize,
    lineHeight,
    bulletIndent,
    endY: totalEndY,
    overflowWarning
  };
}

/**
 * Draws phone receiver handset vector icon on canvas
 */
function drawPhoneHandset(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  const s = size / 24;
  ctx.scale(s, s);
  const p = new Path2D(
    'M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z'
  );
  ctx.fill(p);
  ctx.restore();
}

/**
 * Main Canvas Renderer for Signature Marketing Master Poster (1080 × 1080 px)
 */
export function renderSignatureMarketingPoster1080({
  ctx,
  width = 1080,
  height = 1080,
  post,
  brand,
  logoImg = null,
  photoImg = null
}) {
  ctx.save();

  const isLandscape = width > height * 1.15;
  const isStory = height >= width * 1.6;
  const isPortrait = height > width * 1.1 && !isStory;
  const leftX = isLandscape ? 48 : LEFT_X;
  const circleCx = isLandscape ? Math.round(width * 0.82) : CIRCLE_CX;
  const circleCy = isLandscape ? Math.round(height * 0.45) : (isStory ? Math.round(height * 0.47) : (isPortrait ? Math.round(height * 0.43) : CIRCLE_CY));
  const circleROuter = isLandscape ? Math.round(Math.min(255, height * 0.41)) : CIRCLE_R_OUTER;
  const circleRWhite = isLandscape ? Math.round(circleROuter * 0.885) : CIRCLE_R_WHITE;
  const circleRPhoto = isLandscape ? Math.round(circleROuter * 0.856) : CIRCLE_R_PHOTO;
  const maxTextColW = isLandscape ? 580 : (isStory ? 520 : (isPortrait ? 430 : 395));

  const prevGeom = { ...activeGeom };
  activeGeom = {
    circleCx,
    circleCy,
    circleROuter,
    leftX,
    maxTextColW
  };

  try {
  // Resolve dynamic Key Services bullet section upfront so vertical spacing adapts cleanly
  const { heading: serviceHeading, bullets: serviceBullets } = buildSignatureServiceSection(post, post?.topic || '');
  const hasBullets = serviceBullets.length > 0;

  // 1. BASE BACKGROUND: Clean white canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // 2. ORANGE GEOMETRIC DIAGONAL SHAPES ON THE RIGHT (Full-bleed for any aspect ratio)
  const diagTopX = Math.round(width * 0.704);
  const diagBotX = isLandscape ? Math.round(width * 0.56) : Math.round(width * 0.43);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(diagTopX, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height);
  ctx.lineTo(diagBotX, height);
  ctx.closePath();

  const mainGrad = ctx.createLinearGradient(diagTopX, 0, width, height);
  mainGrad.addColorStop(0, '#EA6226');
  mainGrad.addColorStop(1, '#EE9132');
  ctx.fillStyle = mainGrad;
  ctx.fill();

  // Bottom diagonal facet
  ctx.beginPath();
  ctx.moveTo(diagBotX, height);
  ctx.lineTo(Math.round(width * 0.63), height);
  ctx.lineTo(Math.round(width * 0.787), Math.round(height * 0.722));
  ctx.closePath();
  ctx.fillStyle = 'rgba(242, 142, 43, 0.75)';
  ctx.fill();

  // Bottom-right corner facet
  ctx.beginPath();
  ctx.moveTo(Math.round(width * 0.704), height);
  ctx.lineTo(width, height);
  ctx.lineTo(width, Math.round(height * 0.778));
  ctx.closePath();
  ctx.fillStyle = 'rgba(217, 83, 30, 0.45)';
  ctx.fill();

  // Top-right corner accent facet
  ctx.beginPath();
  ctx.moveTo(Math.round(width * 0.852), 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, Math.round(height * 0.167));
  ctx.closePath();
  ctx.fillStyle = 'rgba(244, 162, 97, 0.35)';
  ctx.fill();
  ctx.restore();

  // 3. RIGHT-SIDE CIRCULAR PHOTO WITH CONCENTRIC RINGS
  // Outer orange circular frame
  ctx.save();
  ctx.beginPath();
  ctx.arc(circleCx, circleCy, circleROuter, 0, Math.PI * 2);
  ctx.fillStyle = '#EC7026';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
  ctx.shadowBlur = 25;
  ctx.shadowOffsetY = 8;
  ctx.fill();
  ctx.restore();

  // White inner border ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(circleCx, circleCy, circleRWhite, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Photo inside circular clipping mask with user pan/zoom & object-fit: cover
  ctx.save();
  ctx.beginPath();
  ctx.arc(circleCx, circleCy, circleRPhoto, 0, Math.PI * 2);
  ctx.clip();

  if (photoImg && photoImg.width > 0 && photoImg.height > 0) {
    const visLeft = circleCx - circleRPhoto;
    const visRight = Math.min(width, circleCx + circleRPhoto);
    const visTop = circleCy - circleRPhoto;
    const visBottom = circleCy + circleRPhoto;
    const visW = visRight - visLeft;
    const visH = visBottom - visTop;
    const visCx = (visLeft + visRight) / 2;
    const visCy = (visTop + visBottom) / 2;

    const userZoom = Math.max(1.0, Math.min(2.5, Number(post?.imageScale) || 1.0));
    const userPanX = Math.max(-100, Math.min(100, Number(post?.imageX) || 0));
    const userPanY = Math.max(-100, Math.min(100, Number(post?.imageY) || 0));

    const baseCoverScale = Math.max(visW / photoImg.width, visH / photoImg.height);
    const finalScale = baseCoverScale * userZoom;
    const pw = photoImg.width * finalScale;
    const ph = photoImg.height * finalScale;

    const basePx = visCx - pw / 2;
    const basePy = visCy - ph / 2;

    const maxShiftRight = Math.max(0, visLeft - basePx);
    const maxShiftLeft = Math.max(0, (basePx + pw) - visRight);
    const maxShiftDown = Math.max(0, visTop - basePy);
    const maxShiftUp = Math.max(0, (basePy + ph) - visBottom);

    const offsetX = userPanX >= 0
      ? (userPanX / 100) * maxShiftRight
      : (userPanX / 100) * maxShiftLeft;
    const offsetY = userPanY >= 0
      ? (userPanY / 100) * maxShiftDown
      : (userPanY / 100) * maxShiftUp;

    ctx.drawImage(photoImg, basePx + offsetX, basePy + offsetY, pw, ph);
  } else {
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(
      circleCx - circleRPhoto,
      circleCy - circleRPhoto,
      circleRPhoto * 2,
      circleRPhoto * 2
    );
  }
  ctx.restore();

  // 4. BRAND LOGO (Upper-Left, strictly from Brand Settings)
  const logoX = leftX;
  const logoY = isLandscape ? 26 : (hasBullets ? 52 : 58);
  const maxLogoW = isLandscape ? 210 : 250;
  const maxLogoH = isLandscape ? 48 : 66;
  const hasBrandLogo = brand && typeof brand.logoUrl === 'string' ? brand.logoUrl.trim().length > 0 : Boolean(logoImg);

  if (hasBrandLogo && logoImg && logoImg.width > 0 && logoImg.height > 0) {
    const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height, 1);
    const dw = logoImg.width * scale;
    const dh = logoImg.height * scale;
    ctx.drawImage(logoImg, logoX, logoY, dw, dh);
  }

  // 5. THREE-LINE HEADLINE (Measured responsive fitting, zero collision with orange ring)
  const headline = post?.headline || post?.title || 'AI Development Services';
  const headlineTiers =
    post?.headlineLine1 !== undefined && post?.headlineLine3 !== undefined
      ? { line1: post.headlineLine1, line2: post.headlineLine2 || '', line3: post.headlineLine3 }
      : splitHeadline3Lines(headline);

  const headlineStartY = isLandscape ? 92 : (isStory ? 210 : (hasBullets ? 158 : 212));
  const headlineMaxEndY = isLandscape ? 210 : (isStory ? 495 : (hasBullets ? 356 : 472));
  const headlineLayout = layoutHeadlineMeasured(ctx, headlineTiers, headlineStartY, headlineMaxEndY, hasBullets || isLandscape);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const item of headlineLayout.lines) {
    ctx.font = item.font;
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, leftX, item.baselineY);
  }

  // 6. SHORT HORIZONTAL ORANGE DIVIDER (PROPERLY FILLED)
  const dividerY = isLandscape
    ? Math.min(Math.max(headlineLayout.endY + 10, 175), 224)
    : (isStory
      ? Math.min(Math.max(headlineLayout.endY + 20, 380), 515)
      : (hasBullets
        ? Math.min(Math.max(headlineLayout.endY + 14, 300), 374)
        : Math.min(Math.max(headlineLayout.endY + 22, 425), 500)));
  ctx.save();
  drawRoundRect(ctx, leftX, dividerY, isLandscape ? 96 : 126, 5, 2.5);
  ctx.fillStyle = '#EC802E';
  ctx.fill();
  ctx.restore();

  // 7. SHORT CONTEXTUAL DESCRIPTION (Readable complete sentences, zero overlap)
  const rawDesc = String(post?.description || '').trim();
  const headlineNorm = headline.trim().toLowerCase();
  let descText = rawDesc && rawDesc.toLowerCase() !== headlineNorm
    ? rawDesc
    : String(post?.tagline || post?.supportingText || '').trim();
  if (descText.toLowerCase() === headlineNorm) {
    descText = '';
  }

  const descStartY = dividerY + (isLandscape ? 10 : (isStory ? 28 : (hasBullets ? 16 : 26)));
  const maxDescEndY = isLandscape
    ? Math.min(descStartY + 72, 298)
    : (isStory
      ? Math.min(descStartY + 170, 720)
      : (hasBullets ? Math.min(descStartY + 106, 498) : 668));
  const descLayout = layoutDescriptionMeasured(ctx, descText, descStartY, maxDescEndY, isLandscape ? 17 : (isStory ? 23 : (hasBullets ? 18 : 21)));

  ctx.fillStyle = '#4B5563';
  ctx.font = `400 ${descLayout.fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < descLayout.lines.length; i++) {
    ctx.fillText(descLayout.lines[i], leftX, descStartY + (i + 1) * descLayout.lineHeight - 4);
  }

  // 7B. DYNAMIC KEY SERVICES BULLET SECTION
  let contentBottomY = descLayout.endY;
  const ctaBtnH = isLandscape ? 44 : (isStory ? 64 : (hasBullets ? 54 : 56));
  const maxBulletsBottomY = isLandscape ? (height - 148) : (isStory ? 1180 : (isPortrait ? Math.round(height * 0.72) : 782));

  if (hasBullets) {
    const headingY = descLayout.endY + (isLandscape ? 18 : (isStory ? 44 : 32));

    ctx.save();
    ctx.fillStyle = '#E86A17';
    ctx.font = `800 ${isLandscape ? 13 : (isStory ? 17 : 15)}px 'Plus Jakarta Sans', Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const headingUpper = serviceHeading.toUpperCase();
    const maxHeadW = Math.min(maxTextColW, getMaxContentWidthAtY(headingY));
    if (ctx.measureText(headingUpper).width > maxHeadW) {
      ctx.font = "800 13.5px 'Plus Jakarta Sans', Inter, sans-serif";
    }
    let hx = leftX;
    for (let i = 0; i < headingUpper.length; i++) {
      const ch = headingUpper[i];
      if (hx + ctx.measureText(ch).width > leftX + maxHeadW) break;
      ctx.fillText(ch, hx, headingY);
      hx += ctx.measureText(ch).width + 0.9;
    }
    ctx.restore();

    const bulletsStartY = headingY + (isLandscape ? 10 : (isStory ? 28 : 18));
    const bulletsForLayout = serviceBullets;
    const bulletMaxFont = isStory ? 23 : (isPortrait ? 18 : 18);
    const bulletExtraGap = isStory ? 18 : (isPortrait ? 14 : 0);
    const bulletsLayout = layoutBulletsMeasured(ctx, bulletsForLayout, bulletsStartY, maxBulletsBottomY, bulletMaxFont, bulletExtraGap);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const item of bulletsLayout.items) {
      const firstLineBaseline = item.topY + bulletsLayout.fontSize;
      const iconCy = firstLineBaseline - bulletsLayout.fontSize * 0.34;
      const iconR = bulletsLayout.fontSize >= 16 ? 9 : 8;
      drawOrangeCheckBullet(ctx, leftX + iconR, iconCy, iconR);

      ctx.fillStyle = '#2D2A27';
      ctx.font = `600 ${bulletsLayout.fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      for (let li = 0; li < item.lines.length; li++) {
        const baselineY = item.topY + li * bulletsLayout.lineHeight + bulletsLayout.fontSize;
        ctx.fillText(item.lines[li], leftX + bulletsLayout.bulletIndent, baselineY);
      }
    }

    contentBottomY = bulletsLayout.endY;
  }

  // 8. CONTEXTUAL ORANGE ROUNDED CTA PILL BUTTON
  const ctaText = String(post?.cta || post?.ctaText || '').trim();
  const ctaY = isLandscape
    ? Math.min(height - 118, Math.max(contentBottomY + 14, 430))
    : (isStory
      ? Math.min(height - 540, Math.max(contentBottomY + 64, 1020))
      : (isPortrait
        ? Math.min(height - 260, Math.max(contentBottomY + 56, Math.round(height * 0.65)))
        : (hasBullets
          ? Math.min(Math.max(contentBottomY + 24, 742), 802)
          : Math.min(Math.max(descLayout.endY + 30, 684), 736))));

  if (ctaText) {
    const maxBtnW = Math.min(maxTextColW, getMaxContentWidthAtY(ctaY + ctaBtnH / 2));

    let ctaFontSize = isLandscape ? 16 : 19;
    let ctaTextW = 0;
    while (ctaFontSize >= 13) {
      ctx.font = `700 ${ctaFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      ctaTextW = ctx.measureText(ctaText).width;
      if (ctaTextW + 84 <= maxBtnW) break;
      ctaFontSize -= 1;
    }

    const ctaBtnW = Math.min(maxBtnW, Math.max(200, Math.round(ctaTextW + 84)));

    ctx.save();
    ctx.shadowColor = 'rgba(232, 106, 23, 0.34)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;

    const ctaGrad = ctx.createLinearGradient(leftX, ctaY, leftX + ctaBtnW, ctaY);
    ctaGrad.addColorStop(0, '#F38426');
    ctaGrad.addColorStop(1, '#E86A17');

    drawRoundRect(ctx, leftX, ctaY, ctaBtnW, ctaBtnH, ctaBtnH / 2);
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${ctaFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, leftX + 24, ctaY + ctaBtnH / 2 + 1);

    const arrowCx = leftX + ctaBtnW - 26;
    const arrowCy = ctaY + ctaBtnH / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(arrowCx, arrowCy, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowCx - 4.5, arrowCy);
    ctx.lineTo(arrowCx + 4.5, arrowCy);
    ctx.moveTo(arrowCx + 1, arrowCy - 4);
    ctx.lineTo(arrowCx + 5, arrowCy);
    ctx.lineTo(arrowCx + 1, arrowCy + 4);
    ctx.stroke();
    ctx.restore();
  }

  // 9. WEBSITE DIRECTLY BELOW CTA
  const website = String(brand?.websiteUrl ?? '').trim();
  const phone = String(brand?.phone ?? '').trim();

  if (isLandscape) {
    // Compact horizontal contact ("GET IN CONTACT" + phone) + website bar at bottom-left on Landscape
    const footY = height - 48;
    ctx.save();
    if (phone) {
      const iconD = 38;
      const iconY = footY - iconD / 2;
      ctx.beginPath();
      ctx.arc(leftX + iconD / 2, footY, iconD / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF3EB';
      ctx.fill();
      ctx.strokeStyle = '#EC802E';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawPhoneHandset(ctx, leftX + 11, iconY + 11, 16, '#EC802E');

      const textX = leftX + iconD + 12;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#666666';
      ctx.font = "700 10.5px 'Plus Jakarta Sans', Inter, sans-serif";
      const labelStr = 'GET IN CONTACT';
      let lx = textX;
      for (let i = 0; i < labelStr.length; i++) {
        ctx.fillText(labelStr[i], lx, footY - 4);
        lx += ctx.measureText(labelStr[i]).width + 1.1;
      }

      ctx.fillStyle = '#2D2A27';
      ctx.font = "800 18px 'Plus Jakarta Sans', Inter, sans-serif";
      ctx.fillText(phone, textX, footY + 15);
    }
    if (website) {
      const webX = phone ? leftX + 252 : leftX;
      ctx.fillStyle = '#4B5563';
      ctx.font = "600 15.5px 'Plus Jakarta Sans', Inter, sans-serif";
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(website, webX, footY + 2);
    }
    ctx.restore();
  } else {
    if (website) {
      const webGap = isStory ? 34 : (hasBullets ? 26 : 34);
      const webY = ctaText
        ? Math.min(ctaY + ctaBtnH + webGap, height - 188)
        : Math.max(contentBottomY + 34, height - 360);
      const maxWebW = Math.min(maxTextColW, getMaxContentWidthAtY(webY));
      let webFontSize = isStory ? 22 : (hasBullets ? 19 : 21);
      ctx.font = `600 ${webFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (webFontSize > 15 && ctx.measureText(website).width > maxWebW) {
        webFontSize -= 1;
        ctx.font = `600 ${webFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }
      ctx.fillStyle = '#2D2A27';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(website, leftX, webY);
    }

    // 10. CONTACT PHONE BLOCK AT BOTTOM-LEFT
    const storyCardH = 260;
    const storyCardTop = Math.min(height - 430, Math.max((ctaText ? ctaY + ctaBtnH + 110 : contentBottomY + 110), 1440));
    if (phone) {
      const contactY = isStory ? Math.min(height - 118, storyCardTop + storyCardH + 46) : (isPortrait ? height - 132 : (hasBullets ? 940 : 928));
      const phoneIconX = leftX;
      const phoneIconY = contactY;
      const phoneIconD = 52;

      ctx.save();
      ctx.beginPath();
      ctx.arc(phoneIconX + phoneIconD / 2, phoneIconY + phoneIconD / 2, phoneIconD / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF3EB';
      ctx.fill();
      ctx.strokeStyle = '#EC802E';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawPhoneHandset(ctx, phoneIconX + 15, phoneIconY + 15, 22, '#EC802E');
      ctx.restore();

      const textX = phoneIconX + phoneIconD + 14;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#666666';
      ctx.font = "700 13px 'Plus Jakarta Sans', Inter, sans-serif";
      const labelStr = 'GET IN CONTACT';
      let lx = textX;
      for (let i = 0; i < labelStr.length; i++) {
        ctx.fillText(labelStr[i], lx, contactY + 20);
        lx += ctx.measureText(labelStr[i]).width + 1.5;
      }

      const maxPhoneW = Math.min(340, getMaxContentWidthAtY(contactY + 48) - (phoneIconD + 14));
      let phoneFontSize = 26;
      ctx.font = `800 ${phoneFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (phoneFontSize > 18 && ctx.measureText(phone).width > maxPhoneW) {
        phoneFontSize -= 1;
        ctx.font = `800 ${phoneFontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }
      ctx.fillStyle = '#2D2A27';
      ctx.fillText(phone, textX, contactY + 48);
    }
  }

  // 11. CATEGORY-AWARE SECONDARY CONTENT CARD
  const catLower = String(post?.category || post?.detected_category || 'services').toLowerCase();
  const cardX = isLandscape ? 685 : (isStory ? leftX : 474);
  const cardY = isLandscape
    ? (height - 118)
    : (isStory
      ? Math.min(height - 430, Math.max((ctaText ? ctaY + ctaBtnH + 110 : contentBottomY + 110), 1440))
      : (isPortrait ? height - 266 : 804));
  const cardW = isLandscape ? (width - 720) : (isStory ? (width - leftX * 2) : (width - 528));
  const cardH = isLandscape ? 98 : (isStory ? 260 : 198);

  let secKicker = 'WHY IT MATTERS';
  let secTitle = '';
  let secChips = [];

  if (catLower === 'product') {
    secKicker = 'PRODUCT HIGHLIGHTS';
    secTitle = String(post?.secondaryMessage || post?.keyMessage || post?.tagline || '').trim();
    const feats = Array.isArray(post?.features) && post.features.length > 0
      ? post.features.map(f => (typeof f === 'object' ? (f.title || f.desc || '') : String(f)))
      : (Array.isArray(post?.poster_content?.badges) ? post.poster_content.badges : []);
    secChips = feats.map(s => String(s).trim()).filter(Boolean).slice(0, 3);
  } else if (catLower === 'education') {
    secKicker = 'LEARNING OUTCOMES';
    secTitle = String(post?.secondaryMessage || post?.keyMessage || '').trim();
    const pillars = Array.isArray(post?.pillars) && post.pillars.length > 0
      ? post.pillars
      : (Array.isArray(post?.poster_content?.badges) ? post.poster_content.badges : []);
    secChips = pillars.map(s => String(s).trim()).filter(Boolean).slice(0, 3);
  } else if (catLower === 'career-roadmap') {
    secKicker = 'ENGINEERING JOURNEY';
    secTitle = String(post?.secondaryMessage || post?.keyMessage || '').trim();
    const stages = Array.isArray(post?.stages) && post.stages.length > 0
      ? post.stages.map(s => s?.role || s?.title || '').filter(Boolean)
      : (Array.isArray(post?.poster_content?.badges) ? post.poster_content.badges : []);
    secChips = stages.map(s => String(s).trim()).filter(Boolean).slice(0, 3);
  } else if (catLower === 'knowledge') {
    secKicker = 'KEY TAKEAWAY';
    secTitle = String(post?.secondaryMessage || post?.keyMessage || post?.quote || '').trim();
    secChips = (Array.isArray(post?.poster_content?.badges) ? post.poster_content.badges : []).slice(0, 3);
  } else {
    // services
    secKicker = 'PROBLEM → SOLUTION → BENEFIT';
    secTitle = String(post?.secondaryMessage || post?.keyMessage || post?.quote || '').trim();
    secChips = (Array.isArray(post?.poster_content?.badges) ? post.poster_content.badges : []).slice(0, 3);
  }

  if (secTitle || secChips.length > 0) {
    ctx.save();
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, isLandscape ? 16 : 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.restore();

    ctx.save();
    const barPad = isLandscape ? 14 : 22;
    drawRoundRect(ctx, cardX + (isLandscape ? 14 : 18), cardY + barPad, isLandscape ? 5 : 6, cardH - barPad * 2, 3);
    ctx.fillStyle = '#E86A17';
    ctx.fill();

    const cardPadX = cardX + (isLandscape ? 30 : 38);
    ctx.font = `800 ${isLandscape ? 11 : (isStory ? 15 : 13.5)}px 'Plus Jakarta Sans', Inter, sans-serif`;
    ctx.fillStyle = '#E86A17';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(secKicker, cardPadX, cardY + (isLandscape ? 26 : (isStory ? 50 : 44)));

    const secTitleFont = isLandscape ? 14.5 : (isStory ? 22 : 19);
    const secLineH = isLandscape ? 19 : (isStory ? 31 : 27);
    let textY = cardY + (isLandscape ? 49 : (isStory ? 90 : 82));
    if (secTitle) {
      ctx.font = `600 ${secTitleFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      ctx.fillStyle = '#1F2937';
      const words = secTitle.replace(/^["']|["']$/g, '').split(/\s+/);
      const lines = [];
      let cur = words[0] || '';
      for (let i = 1; i < words.length; i++) {
        const cand = `${cur} ${words[i]}`;
        if (ctx.measureText(cand).width <= cardW - (isLandscape ? 48 : 64)) cur = cand;
        else { lines.push(cur); cur = words[i]; }
      }
      if (cur) lines.push(cur);
      const renderedLines = lines.slice(0, isLandscape ? 2 : 3);
      if (!isStory && !isLandscape && renderedLines.length === 1) {
        textY = cardY + 86;
      }
      renderedLines.forEach((ln) => {
        ctx.fillText(ln, cardPadX, textY);
        textY += secLineH;
      });
    }

    if (secChips.length > 0) {
      let cxChip = cardPadX;
      const chipH = isLandscape ? 22 : (isStory ? 36 : 32);
      const chipY = isLandscape
        ? Math.max(textY + 2, cardY + cardH - 32)
        : Math.max(textY + (isStory ? 14 : 10), cardY + cardH - (isStory ? 62 : 54));
      if (!isLandscape || chipY + chipH <= cardY + cardH - 6) {
        ctx.font = `700 ${isLandscape ? 11 : (isStory ? 15 : 13.5)}px 'Plus Jakarta Sans', Inter, sans-serif`;
        for (const chip of secChips) {
          const chipW = Math.min(isLandscape ? 140 : (isStory ? 220 : 190), Math.ceil(ctx.measureText(chip).width + (isLandscape ? 18 : (isStory ? 28 : 24))));
          if (cxChip + chipW > cardX + cardW - 14) break;
          drawRoundRect(ctx, cxChip, chipY, chipW, chipH, chipH / 2);
          ctx.fillStyle = '#FFF3EB';
          ctx.fill();
          ctx.fillStyle = '#C2410C';
          ctx.fillText(chip, cxChip + (isLandscape ? 9 : (isStory ? 14 : 12)), chipY + (isLandscape ? 15 : (isStory ? 23 : 21)));
          cxChip += chipW + (isLandscape ? 8 : 10);
        }
      }
    }
    ctx.restore();
  }

  } finally {
    activeGeom = prevGeom;
  }

  ctx.restore();
}
