/**
 * Design templates, color palettes, and dimensions for PostCraft AI
 * Phase 7: Two Verified Master Templates for Instagram Square (1080 × 1080 px):
 * 1. Services — Fixed Master (services-fixed-1080)
 * 2. Signature Marketing — Exact Reference (signature-orange-1080)
 */

const INSTAGRAM_SQUARE = {
  id: 'instagram-square',
  platform: 'Instagram',
  formatName: 'Square Feed',
  label: 'Instagram Square Feed',
  width: 1080,
  height: 1080,
  aspect: '1:1',
  description: '1080 × 1080 px (Instagram Square Feed)'
};

const INSTAGRAM_PORTRAIT = {
  id: 'instagram-portrait',
  platform: 'Instagram',
  formatName: 'Portrait Feed',
  label: 'Instagram Portrait Feed',
  width: 1080,
  height: 1350,
  aspect: '4:5',
  description: '1080 × 1350 px (Instagram Portrait Feed)'
};

const INSTAGRAM_STORY = {
  id: 'instagram-story',
  platform: 'Instagram',
  formatName: 'Story / Reels',
  label: 'Instagram Story / Reels',
  width: 1080,
  height: 1920,
  aspect: '9:16',
  description: '1080 × 1920 px (Instagram Story / Reels)'
};

const LINKEDIN_SQUARE = {
  id: 'linkedin-square',
  platform: 'LinkedIn',
  formatName: 'Square Post',
  label: 'LinkedIn Square Post',
  width: 1080,
  height: 1080,
  aspect: '1:1',
  description: '1080 × 1080 px (LinkedIn Square Post)'
};

const LINKEDIN_PORTRAIT = {
  id: 'linkedin-portrait',
  platform: 'LinkedIn',
  formatName: 'Portrait Post',
  label: 'LinkedIn Portrait Post',
  width: 1080,
  height: 1350,
  aspect: '4:5',
  description: '1080 × 1350 px (LinkedIn Portrait Post)'
};

const LINKEDIN_LANDSCAPE = {
  id: 'linkedin-landscape',
  platform: 'LinkedIn',
  formatName: 'Landscape Post',
  label: 'LinkedIn Landscape Post',
  width: 1200,
  height: 627,
  aspect: '1.91:1',
  description: '1200 × 627 px (LinkedIn Landscape Post)'
};

const FACEBOOK_SQUARE = {
  id: 'facebook-square',
  platform: 'Facebook',
  formatName: 'Square Feed',
  label: 'Facebook Square Feed',
  width: 1080,
  height: 1080,
  aspect: '1:1',
  description: '1080 × 1080 px (Facebook Square Feed)'
};

const FACEBOOK_PORTRAIT = {
  id: 'facebook-portrait',
  platform: 'Facebook',
  formatName: 'Portrait Feed',
  label: 'Facebook Portrait Feed',
  width: 1080,
  height: 1350,
  aspect: '4:5',
  description: '1080 × 1350 px (Facebook Portrait Feed)'
};

const FACEBOOK_STORY = {
  id: 'facebook-story',
  platform: 'Facebook',
  formatName: 'Story',
  label: 'Facebook Story',
  width: 1080,
  height: 1920,
  aspect: '9:16',
  description: '1080 × 1920 px (Facebook Story)'
};

const X_SQUARE = {
  id: 'x-square',
  platform: 'X (Twitter)',
  formatName: 'Square Post',
  label: 'X Square Post',
  width: 1080,
  height: 1080,
  aspect: '1:1',
  description: '1080 × 1080 px (X / Twitter Square Post)'
};

const X_LANDSCAPE = {
  id: 'x-landscape',
  platform: 'X (Twitter)',
  formatName: 'Landscape Post',
  label: 'X Landscape Post',
  width: 1200,
  height: 675,
  aspect: '16:9',
  description: '1200 × 675 px (X / Twitter Landscape Post)'
};

export const IMAGE_DIMENSIONS = new Proxy({
  'instagram-square': INSTAGRAM_SQUARE,
  'instagram-portrait': INSTAGRAM_PORTRAIT,
  'instagram-story': INSTAGRAM_STORY,
  'linkedin-square': LINKEDIN_SQUARE,
  'linkedin-portrait': LINKEDIN_PORTRAIT,
  'linkedin-landscape': LINKEDIN_LANDSCAPE,
  'facebook-square': FACEBOOK_SQUARE,
  'facebook-portrait': FACEBOOK_PORTRAIT,
  'facebook-story': FACEBOOK_STORY,
  'x-square': X_SQUARE,
  'x-landscape': X_LANDSCAPE
}, {
  get(target, prop) {
    if (typeof prop === 'string' && prop in target) return target[prop];
    if (typeof prop === 'symbol' || prop === 'toJSON') return target[prop];
    return INSTAGRAM_SQUARE;
  }
});

/**
 * Configurable mapping from Excel Platform names to format IDs in IMAGE_DIMENSIONS.
 */
export const PLATFORM_FORMAT_CONFIG = {
  instagram: { platform: 'Instagram', formatId: 'instagram-square' },
  linkedin: { platform: 'LinkedIn', formatId: 'linkedin-landscape' },
  facebook: { platform: 'Facebook', formatId: 'facebook-portrait' },
  'x (twitter)': { platform: 'X (Twitter)', formatId: 'x-landscape' }
};

const PLATFORM_ALIASES = {
  instagram: 'instagram',
  ig: 'instagram',
  linkedin: 'linkedin',
  li: 'linkedin',
  facebook: 'facebook',
  fb: 'facebook',
  'x (twitter)': 'x (twitter)',
  x: 'x (twitter)',
  twitter: 'x (twitter)',
  'x/twitter': 'x (twitter)'
};

/**
 * Resolve an Excel Platform cell into a validated formatId and target pixel dimensions.
 * Never falls back silently when platform is missing or invalid.
 */
export function resolvePlatformFormat(rawPlatform) {
  const cleaned = String(rawPlatform || '').trim();
  if (!cleaned) {
    return {
      valid: false,
      platform: '',
      formatId: null,
      width: null,
      height: null,
      error: 'Missing Platform value. Supported: Instagram, LinkedIn, Facebook, X (Twitter).'
    };
  }
  const canonicalKey = PLATFORM_ALIASES[cleaned.toLowerCase()];
  const configEntry = canonicalKey ? PLATFORM_FORMAT_CONFIG[canonicalKey] : null;
  if (!configEntry) {
    return {
      valid: false,
      platform: cleaned,
      formatId: null,
      width: null,
      height: null,
      error: `Invalid Platform "${cleaned}". Supported: Instagram, LinkedIn, Facebook, X (Twitter).`
    };
  }
  const dim = IMAGE_DIMENSIONS[configEntry.formatId];
  return {
    valid: true,
    platform: configEntry.platform,
    formatId: configEntry.formatId,
    width: dim.width,
    height: dim.height,
    error: ''
  };
}

export const EXCEL_SIZE_OPTIONS = {
  '1080x1080': { label: 'Instagram Square', formatId: 'instagram-square', width: 1080, height: 1080 },
  '1080x1350': { label: 'Portrait', formatId: 'instagram-portrait', width: 1080, height: 1350 },
  '1080x1920': { label: 'Instagram Story', formatId: 'instagram-story', width: 1080, height: 1920 },
  '1200x675': { label: 'X Landscape', formatId: 'x-landscape', width: 1200, height: 675 },
  '1200x627': { label: 'LinkedIn Landscape', formatId: 'linkedin-landscape', width: 1200, height: 627 }
};

const EXCEL_SIZE_ALIASES = {
  '1080x1080': '1080x1080',
  'instagram square': '1080x1080',
  'instagram square: 1080x1080': '1080x1080',
  'instagram square (1080x1080)': '1080x1080',
  square: '1080x1080',
  '1080x1350': '1080x1350',
  portrait: '1080x1350',
  'portrait: 1080x1350': '1080x1350',
  'portrait (1080x1350)': '1080x1350',
  'instagram portrait': '1080x1350',
  'linkedin portrait': '1080x1350',
  'facebook portrait': '1080x1350',
  '1080x1920': '1080x1920',
  'instagram story': '1080x1920',
  'instagram story: 1080x1920': '1080x1920',
  'instagram story (1080x1920)': '1080x1920',
  story: '1080x1920',
  '1200x675': '1200x675',
  'x landscape': '1200x675',
  'x landscape: 1200x675': '1200x675',
  'x landscape (1200x675)': '1200x675',
  '1200x627': '1200x627',
  'linkedin landscape': '1200x627',
  'linkedin landscape: 1200x627': '1200x627',
  'linkedin landscape (1200x627)': '1200x627'
};

/**
 * Resolve Excel Platform + optional Size independently.
 * When Size is provided, it controls formatId/width/height regardless of Platform.
 * When Size is blank/missing, falls back to Platform's default dimensions.
 */
export function resolvePlatformAndSize(rawPlatform, rawSize) {
  const platInfo = resolvePlatformFormat(rawPlatform);
  if (!platInfo.valid) {
    return {
      ...platInfo,
      size: String(rawSize || '').trim(),
      sizeValid: true,
      sizeSource: 'invalid_platform'
    };
  }

  const cleanedSize = String(rawSize || '').trim();
  if (!cleanedSize) {
    return {
      ...platInfo,
      size: '',
      sizeValid: true,
      sizeSource: 'platform_default'
    };
  }

  const norm = cleanedSize.toLowerCase().replace(/\s*×\s*|\s+x\s+/g, 'x').replace(/\s+/g, ' ');
  const canonical = EXCEL_SIZE_ALIASES[norm];
  const sizeSpec = canonical ? EXCEL_SIZE_OPTIONS[canonical] : null;
  if (!sizeSpec) {
    return {
      valid: false,
      platform: platInfo.platform,
      size: cleanedSize,
      sizeValid: false,
      sizeSource: 'invalid',
      formatId: null,
      width: null,
      height: null,
      error: `Invalid Size "${cleanedSize}". Supported: 1080x1080, 1080x1350, 1080x1920, 1200x675, 1200x627.`
    };
  }

  const dim = IMAGE_DIMENSIONS[sizeSpec.formatId];
  return {
    valid: true,
    platform: platInfo.platform,
    size: canonical,
    sizeValid: true,
    sizeSource: 'size_column',
    formatId: sizeSpec.formatId,
    width: dim.width,
    height: dim.height,
    error: ''
  };
}

export const DESIGN_STYLES = [
  {
    id: 'services-fixed-1080',
    name: 'Services — Fixed Master (Instagram Square)',
    badge: 'Fixed Master',
    category: 'services',
    supportedCategories: ['services'],
    purpose: 'Structured B2B service and capability showcase with clean checklist and vector illustration',
    suitableContentTypes: ['service_promotion', 'service_provider_discovery', 'b2b_consulting'],
    layout: 'services-fixed-1080',
    dark: false,
    bgType: 'clean-white',
    bgStart: '#FFFFFF',
    bgEnd: '#FFFFFF',
    accentColor: '#018A83',
    secondaryAccent: '#00A2A2',
    textColor: '#0B0F19',
    textSecondary: '#018A83',
    cardBg: '#FFFFFF',
    cardBorder: 'transparent',
    ctaBg: '#018A83',
    ctaText: '#FFFFFF',
    categoryPillBg: 'rgba(1, 138, 131, 0.08)',
    categoryPillText: '#018A83',
    categoryPillBorder: 'rgba(1, 138, 131, 0.3)',
    description: 'InfiniteTech AI white-background fixed-layout master poster (1080 × 1080 px) with fixed logo, bold headline, teal section heading, checkmark capabilities, right-side illustration, and full-width contact footer.'
  },
  {
    id: 'signature-orange-1080',
    name: 'Signature Marketing (Instagram Square)',
    badge: 'Exact Reference',
    category: 'marketing',
    supportedCategories: ['services', 'knowledge', 'product', 'education', 'festival', 'career-roadmap'],
    purpose: 'High-impact editorial, educational, product, festive, or brand-forward marketing poster with circular photography',
    suitableContentTypes: ['educational_explainer', 'thought_leadership', 'product_showcase', 'pricing_guide', 'course_program', 'festival_greeting', 'engineer_story', 'brand_marketing'],
    layout: 'signature-orange-1080',
    dark: false,
    bgType: 'diagonal-orange',
    bgStart: '#FFFFFF',
    bgEnd: '#FFFFFF',
    accentColor: '#EC802E',
    secondaryAccent: '#EA6226',
    textColor: '#2D2A27',
    textSecondary: '#555555',
    cardBg: '#FFFFFF',
    cardBorder: 'transparent',
    ctaBg: '#EC802E',
    ctaText: '#FFFFFF',
    categoryPillBg: 'rgba(236, 128, 46, 0.1)',
    categoryPillText: '#EC802E',
    categoryPillBorder: 'rgba(236, 128, 46, 0.3)',
    description: 'Exact reference reproduction poster (1080 × 1080 px) with 3-tier headline hierarchy, orange diagonal geometric shapes, circular photograph with white and orange rings, and lower contact block.'
  },
  {
    id: 'hiring-master-1080',
    name: 'Hiring & Jobs — Master (Instagram Square)',
    badge: 'Hiring Master',
    category: 'hiring',
    supportedCategories: ['hiring'],
    purpose: 'Corporate recruitment and job vacancy announcement',
    suitableContentTypes: ['job_opening', 'recruitment', 'talent_acquisition'],
    layout: 'hiring-master-1080',
    dark: false,
    bgType: 'clean-white-teal',
    bgStart: '#FFFFFF',
    bgEnd: '#FFFFFF',
    accentColor: '#018A83',
    secondaryAccent: '#E56B1F',
    textColor: '#111C2D',
    textSecondary: '#334155',
    cardBg: '#FFFFFF',
    cardBorder: 'transparent',
    ctaBg: '#018A83',
    ctaText: '#FFFFFF',
    categoryPillBg: '#FDECE0',
    categoryPillText: '#D95E16',
    categoryPillBorder: 'rgba(229, 107, 31, 0.3)',
    description: 'Dedicated corporate recruitment poster (1080 × 1080 px) with WE ARE HIRING badge, bold dynamic job title, adaptive verified details, role-matched circular photo with orange frame, teal CTA, and fixed branded footer.'
  },
  {
    id: 'festival-universal-1080',
    name: 'Universal Festival Greeting (Instagram Square)',
    badge: 'Festival Master',
    category: 'festival',
    supportedCategories: ['festival'],
    purpose: 'Universal cultural celebration & festival greeting poster adapting palette, decorations, and motif dynamically to any festival worldwide',
    suitableContentTypes: ['festival_greeting', 'holiday_wishes', 'cultural_celebration'],
    layout: 'festival-universal-1080',
    dark: false,
    bgType: 'cultural-adaptive',
    bgStart: '#FFFDF8',
    bgEnd: '#FFFFFF',
    accentColor: '#D97706',
    secondaryAccent: '#018A83',
    textColor: '#1F2937',
    textSecondary: '#475569',
    cardBg: '#FFFFFF',
    cardBorder: 'transparent',
    ctaBg: '#D97706',
    ctaText: '#FFFFFF',
    categoryPillBg: 'rgba(217, 119, 6, 0.12)',
    categoryPillText: '#B45309',
    categoryPillBorder: 'rgba(217, 119, 6, 0.3)',
    description: 'One reusable universal Festival Poster Template (1080 × 1080 px) supporting Diwali, Pongal, Christmas, Eid, Holi, New Year, Onam, and any global occasion with adaptive cultural palette, motifs, and InfiniteTech AI branding.'
  }
];

export const VALID_TEMPLATE_IDS = new Set(DESIGN_STYLES.map(s => s.id));

export function getDesignStyleById(styleId) {
  return DESIGN_STYLES.find(s => s.id === styleId) || DESIGN_STYLES[0];
}

export const COLOR_PALETTES = [
  { id: 'orange-marketing', name: 'Signature Orange', primary: '#EC802E', secondary: '#EA6226' },
  { id: 'teal-infinitetech', name: 'InfiniteTech Teal', primary: '#018A83', secondary: '#00A2A2' },
  { id: 'brand', name: 'Brand Colors', primary: null, secondary: null, isBrand: true },
  { id: 'electric-blue', name: 'Electric Blue', primary: '#2563EB', secondary: '#60A5FA' },
  { id: 'slate-charcoal', name: 'Slate Executive', primary: '#334155', secondary: '#64748B' }
];

export const BACKGROUND_PATTERNS = [
  { id: 'subtle', name: 'Minimalist Clean', icon: 'square' }
];
