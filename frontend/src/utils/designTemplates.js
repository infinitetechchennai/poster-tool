/**
 * Design templates, color palettes, and dimensions for PostCraft AI
 * Phase 7: Two Verified Master Templates for Instagram Square (1080 × 1080 px):
 * 1. Services — Fixed Master (services-fixed-1080)
 * 2. Signature Marketing — Exact Reference (signature-orange-1080)
 */

const INSTAGRAM_SQUARE = {
  id: 'instagram-square',
  label: 'Instagram Square',
  width: 1080,
  height: 1080,
  aspect: '1:1',
  description: '1080 × 1080 px (Verified Master Canvas)'
};

export const IMAGE_DIMENSIONS = new Proxy({
  'instagram-square': INSTAGRAM_SQUARE
}, {
  get(target, prop) {
    if (typeof prop === 'string' && prop in target) return target[prop];
    if (typeof prop === 'symbol' || prop === 'toJSON') return target[prop];
    return INSTAGRAM_SQUARE;
  }
});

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
