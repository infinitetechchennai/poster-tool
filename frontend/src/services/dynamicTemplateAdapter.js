/**
 * InfiniteTech AI - Dynamic Content & Template Adapter
 * Dynamically synthesizes, shapes, and maps content across all 65 canvas templates
 * using real database keywords, intents, and business metrics without cross-category contamination.
 */

import { TEMPLATE_DEFAULT_CONTENT } from '../utils/templateDefaultContent.js';
import { DESIGN_STYLES } from '../utils/designTemplates.js';
import { SMART_CATEGORY_DOMAINS } from './contentGenerator.js';
import { deriveContextualProductCta } from './groqSchema.js';

// Common tech stacks mapped by business cluster
export const CLUSTER_TECH_STACKS = {
  'ai & machine learning': ['Python', 'PyTorch', 'TensorFlow', 'FastAPI', 'Kubernetes', 'Docker', 'LLMs', 'LangChain'],
  'mobile app development': ['React Native', 'Flutter', 'Swift', 'Kotlin', 'Node.js', 'Firebase', 'GraphQL', 'REST API'],
  'custom software development': ['TypeScript', 'Next.js', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'Python'],
  'website & web app development': ['React', 'Next.js', 'TypeScript', 'TailwindCSS', 'Node.js', 'PostgreSQL', 'Vercel'],
  'cloud & devops': ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'Python', 'CI/CD', 'Prometheus', 'Grafana'],
  'data analytics & bi': ['Python', 'SQL', 'Snowflake', 'dbt', 'PowerBI', 'Tableau', 'Kafka', 'PostgreSQL']
};

/**
 * Strips category-specific prefixes like 'WE ARE HIRING:', 'HAPPY DIWALI:', 'PROBLEM VS SOLUTION:', etc.
 * to extract the pure underlying topic.
 */
export function extractCoreTopic(text = '') {
  if (!text) return 'Why AI-First Enterprises Scale 10x Faster';
  let clean = String(text).trim();

  // Strip hiring prefixes
  clean = clean.replace(/^(we\s+are\s+hiring\s*:\s*|we're\s+hiring\s*:\s*|hiring\s*:\s*|open\s+position\s*:\s*|career\s+opportunity\s*:\s*|join\s+our\s+team\s*:\s*)/i, '');

  // Strip festival prefixes
  clean = clean.replace(/^(happy\s+diwali\s*:\s*|happy\s+pongal\s*:\s*|happy\s+new\s+year\s*(?:202[6-9])?\s*:\s*|merry\s+christmas\s*:\s*|eid\s+mubarak\s*:\s*|festive\s+greetings\s*:\s*|mega\s+festive\s+sale\s*:\s*)/i, '');

  // Strip insight & comparison prefixes
  clean = clean.replace(/^(problem\s*vs\s*solution\s*:\s*|strategic\s+insight\s*:\s*|brand\s+strategy\s*:\s*|case\s+study\s*:\s*|did\s+you\s+know\s*:\s*)/i, '');

  // Strip career roadmap prefixes
  clean = clean.replace(/^(life\s+of\s+an?\s+|life\s+of\s+)/i, '');

  clean = clean.trim();
  return clean || 'Why AI-First Enterprises Scale 10x Faster';
}

/**
 * Derives a clean role or title from any keyword text
 */
export function formatKeywordTitle(text = '') {
  if (!text) return 'Enterprise AI Innovation';
  const clean = extractCoreTopic(text);
  return clean
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Intelligently estimates seniority, experience, and salary from keyword/headline text
 */
export function estimateSeniorityAndSalary(text = '') {
  const lower = (text || '').toLowerCase();
  if (lower.includes('lead') || lower.includes('architect') || lower.includes('director') || lower.includes('head') || lower.includes('vp')) {
    return { experience: '7 - 10+ Years', salary: '₹30 - 45 LPA', fresherSalary: 'Not Applicable (Senior Only)' };
  }
  if (lower.includes('senior') || lower.includes('sr.') || lower.includes('lead')) {
    return { experience: '5 - 8 Years', salary: '₹20 - 30 LPA', fresherSalary: '₹6 - 8 LPA' };
  }
  if (lower.includes('junior') || lower.includes('entry') || lower.includes('intern') || lower.includes('associate') || lower.includes('fresher')) {
    return { experience: '0 - 2 Years', salary: '₹6 - 10 LPA', fresherSalary: '₹4 - 6 LPA' };
  }
  return { experience: '3 - 5 Years', salary: '₹15 - 25 LPA', fresherSalary: '₹5 - 7 LPA' };
}

/**
 * Detects the most appropriate domain configuration from the topic text
 */
export function detectTopicDomain(topic = '') {
  const t = (topic || '').toLowerCase();
  if (t.includes('cyber') || t.includes('security') || t.includes('soc') || t.includes('penetration') || t.includes('threat') || t.includes('infosec')) {
    return SMART_CATEGORY_DOMAINS.cybersecurity || SMART_CATEGORY_DOMAINS.cloud_devops;
  }
  if (t.includes('mobile') || t.includes('app dev') || t.includes('ios') || t.includes('android') || t.includes('flutter') || t.includes('react native')) {
    return SMART_CATEGORY_DOMAINS.mobile_apps || SMART_CATEGORY_DOMAINS.frontend;
  }
  if (t.includes('data analytic') || t.includes('analytics') || t.includes('business intelligence') || t.includes('power bi') || t.includes('tableau') || t.includes('snowflake') || t.includes('dashboard')) {
    return SMART_CATEGORY_DOMAINS.data_analytics || SMART_CATEGORY_DOMAINS.backend;
  }
  if (t.includes('custom software') || t.includes('software development') || t.includes('software engineer') || t.includes('enterprise software')) {
    return SMART_CATEGORY_DOMAINS.custom_software || SMART_CATEGORY_DOMAINS.backend;
  }
  if (t.includes('cloud') || t.includes('devops') || t.includes('aws') || t.includes('kubernetes') || t.includes('docker') || t.includes('terraform') || t.includes('sre') || t.includes('infrastructure')) {
    return SMART_CATEGORY_DOMAINS.cloud_devops;
  }
  if (t.includes('ai') || t.includes('ml') || t.includes('machine learning') || t.includes('llm') || t.includes('gpt') || t.includes('neural') || t.includes('agent') || t.includes('model') || t.includes('data')) {
    return SMART_CATEGORY_DOMAINS.ai_ml;
  }
  if (t.includes('frontend') || t.includes('react') || t.includes('ui') || t.includes('next.js') || t.includes('web') || t.includes('css')) {
    return SMART_CATEGORY_DOMAINS.frontend;
  }
  if (t.includes('backend') || t.includes('node') || t.includes('api') || t.includes('microservice') || t.includes('database') || t.includes('sql') || t.includes('golang') || t.includes('java')) {
    return SMART_CATEGORY_DOMAINS.backend;
  }
  if (t.includes('design') || t.includes('figma') || t.includes('creative') || t.includes('branding') || t.includes('ux') || t.includes('graphic')) {
    return SMART_CATEGORY_DOMAINS.graphic_design;
  }
  if (t.includes('marketing') || t.includes('seo') || t.includes('growth') || t.includes('campaign') || t.includes('content') || t.includes('social')) {
    return SMART_CATEGORY_DOMAINS.marketing_growth;
  }
  // Default to AI & Machine Learning for modern tech
  return SMART_CATEGORY_DOMAINS.ai_ml;
}

/**
 * Dynamically derives contextual section heading question or statement
 * for Services posters when not explicitly supplied by Groq.
 */
export function deriveDynamicSectionHeading(topic = '', headline = '') {
  const t = ((topic || '') + ' ' + (headline || '')).toLowerCase();
  if (t.includes('ai') || t.includes('artificial') || t.includes('machine learning') || t.includes('neural') || t.includes('bot')) {
    return 'WHAT CAN AI DO FOR YOUR BUSINESS?';
  }
  if (t.includes('web') || t.includes('website') || t.includes('frontend') || t.includes('full stack') || t.includes('fullstack') || t.includes('site')) {
    return 'WHAT CAN WE BUILD FOR YOUR BUSINESS?';
  }
  if (t.includes('mobile') || t.includes('app') || t.includes('ios') || t.includes('android') || t.includes('flutter')) {
    return 'WHAT CAN YOUR MOBILE APP DELIVER?';
  }
  if (t.includes('marketing') || t.includes('seo') || t.includes('social') || t.includes('campaign') || t.includes('growth') || t.includes('online')) {
    return 'HOW CAN WE GROW YOUR ONLINE PRESENCE?';
  }
  if (t.includes('cloud') || t.includes('devops') || t.includes('aws') || t.includes('azure') || t.includes('kubernetes') || t.includes('infrastructure')) {
    return 'HOW CAN CLOUD TECHNOLOGY HELP YOUR BUSINESS?';
  }
  if (t.includes('cyber') || t.includes('security') || t.includes('soc') || t.includes('penetration') || t.includes('threat') || t.includes('infosec')) {
    return 'HOW CAN WE PROTECT YOUR DIGITAL ASSETS?';
  }
  if (t.includes('custom software') || t.includes('software development') || t.includes('software engineer') || t.includes('enterprise software')) {
    return 'WHAT CUSTOM SOFTWARE CAN WE ENGINEER FOR YOU?';
  }
  if (t.includes('data') || t.includes('analytic') || t.includes('bi') || t.includes('dashboard') || t.includes('intelligence')) {
    return 'HOW CAN DATA DRIVE YOUR BUSINESS DECISIONS?';
  }
  // Generic / unseen dynamic topic derivation
  const clean = (topic || headline || '').replace(/services?|solutions?|technolog(y|ies)|consulting|agency|company/gi, '').trim();
  if (clean.length > 2 && clean.split(/\s+/).length <= 4) {
    return `WHAT CAN ${clean.toUpperCase()} DO FOR YOUR BUSINESS?`;
  }
  return 'WHAT CAN OUR SOLUTIONS DO FOR YOUR BUSINESS?';
}

/**
 * Builds rich dynamic post content from a PostgreSQL keyword object and its intents
 */
export function synthesizeFromKeyword(keywordObj, brand = {}, targetCategory = 'hiring', targetStyleId = 'hiring-01', intentsList = []) {
  if (!keywordObj) return null;

  const rawText = keywordObj.keyword_text || '';
  const title = formatKeywordTitle(rawText);
  const clusterLower = (keywordObj.cluster_name || '').toLowerCase();
  const seniority = estimateSeniorityAndSalary(rawText);

  let techStack = CLUSTER_TECH_STACKS[clusterLower] || CLUSTER_TECH_STACKS['custom software development'];

  let beforePoints = [];
  let afterPoints = [];
  let keyPoints = [];

  if (intentsList && intentsList.length > 0) {
    const considerationIntents = intentsList.filter(i => i.buying_stage === 'Consideration');
    const decisionIntents = intentsList.filter(i => i.buying_stage === 'Decision');

    beforePoints = considerationIntents.slice(0, 3).map(i => i.audience_need || i.intent_phrase);
    afterPoints = decisionIntents.slice(0, 3).map(i => i.intent_phrase || i.audience_need);
    keyPoints = intentsList.slice(0, 4).map(i => i.intent_phrase || i.audience_need);
  }

  if (beforePoints.length < 3) {
    beforePoints = [
      keywordObj.business_problem || `Legacy processes struggle with scaling ${rawText}`,
      'Prolonged turnaround cycles and unpredictable technical ROI',
      'Fragmented vendor management without end-to-end SLA accountability'
    ];
  }

  if (afterPoints.length < 3) {
    afterPoints = [
      `Accelerate ${rawText} with dedicated agile engineering squads`,
      'Achieve proprietary competitive advantage and sub-second velocity',
      'Zero-downtime integration with 24/7 mission-critical SLA backing'
    ];
  }

  if (keyPoints.length < 4) {
    keyPoints = [
      `Autonomous Agents: Eliminate manual provisioning latency entirely across enterprise clusters.`,
      `Self-Healing Resilience: Guarantee 99.99% uptime autonomously through real-time health checks.`,
      `Agentic Workflows: Dynamically optimize distributed resource allocation with sub-10ms latency.`,
      `Predictive Telemetry: Prevent costly enterprise downtime and resource waste before failures occur.`
    ];
  }

  const deliverables = [
    `Enterprise ${title} Architecture & Blueprinting`,
    'Production-Grade Microservices & API Orchestration',
    'Automated Zero-Downtime CI/CD Delivery Pipelines',
    'High-Availability Database Clustering & Replication',
    'SOC2 & Enterprise Security Compliance Integration',
    '24/7 Incident Response & Performance Telemetry'
  ];

  const productFeatures = [
    { title: 'Sub-Second Velocity', desc: `Deploy enterprise ${rawText} workloads 10x faster.` },
    { title: 'Autonomous Guardrails', desc: 'Enforce enterprise security and compliance automatically.' },
    { title: 'Predictive Scalability', desc: 'Elastic compute scaling that optimizes performance and cost.' },
    { title: 'Real-Time Telemetry', desc: 'Comprehensive observability, SLO monitoring, and instant alerts.' }
  ];

  return {
    category: targetCategory,
    styleId: targetStyleId,
    cleanTopic: rawText,
    headline: targetCategory === 'hiring' ? `WE ARE HIRING: Senior ${title}` : `Transform Your Business With ${title}`,
    headlinePrefix: targetCategory === 'hiring' ? "WE'RE HIRING" : 'STRATEGIC INSIGHT',
    role: `Senior ${title}`,
    roleTitle: `Senior ${title}`,
    tagline: `Accelerate Innovation and Scalability with Modern ${title}`,
    description: keywordObj.business_problem || `Empowering modern enterprises with resilient, high-velocity ${rawText} capabilities.`,
    experience: seniority.experience,
    salary: seniority.salary,
    fresherSalary: seniority.fresherSalary,
    location: 'Bengaluru / Hybrid',
    employmentType: 'Full-Time | Immediate Joiner',
    openings: '3 Openings',
    qualification: 'B.Tech / B.E / MCA / Equivalent',
    industry: keywordObj.cluster_name || 'Enterprise Technology',
    techStack,
    requirements: keyPoints,
    keyPoints,
    deliverables,
    features: productFeatures,
    serviceName: `${title} Services`,
    productName: null,
    beforeTitle: 'BEFORE: TRADITIONAL FRICTION',
    beforePoints,
    beforeImage: '/images_ai/software%20development/pexels-ketut-subiyanto-4623179.jpg',
    afterTitle: 'AFTER: INFINITETECH VELOCITY',
    afterPoints,
    afterImage: '/images_ai/software%20development/pexels-mikhail-nilov-7988742.jpg',
    cta: targetCategory === 'hiring' ? 'Apply Now — Fast-Track Review →' : `Schedule a Consultation on ${title} →`,
    phone: brand.phone || '+91 99765 63210',
    email: brand.email || 'contact@infinitetechai.com',
    websiteUrl: brand.websiteUrl || 'www.infinitetechai.com',
    companyName: brand.companyName || 'InfiniteTech AI',
    keywordId: keywordObj.keyword_id,
    avgMonthlySearches: keywordObj.avg_monthly_searches,
    commercialIntentScore: keywordObj.commercial_intent_score
  };
}

/**
 * Seamlessly adapts current post content to any new template layout
 * without resetting to static mock text and with STRICT category isolation!
 */
export function adaptContentToTemplate(currentPost, newStyleId, brand = {}, keywordObj = null, explicitCategory = null) {
  // 1. Determine target category
  let targetCategory = explicitCategory;
  if (!targetCategory) {
    if (newStyleId.startsWith('hiring-')) {
      targetCategory = 'hiring';
    } else if (newStyleId.startsWith('product-')) {
      targetCategory = 'product';
    } else if (newStyleId.startsWith('festival-')) {
      targetCategory = 'festival';
    } else if (newStyleId.startsWith('common-')) {
      targetCategory = 'knowledge';
    } else {
      const styleObj = DESIGN_STYLES.find(s => s.id === newStyleId);
      targetCategory = styleObj?.category || currentPost?.category || 'knowledge';
    }
  }

  const isBeforeAfter = (newStyleId >= 'common-21' && newStyleId <= 'common-30');

  // If no post exists yet, synthesize from keyword or use a dynamic default
  if (!currentPost) {
    if (keywordObj) {
      return synthesizeFromKeyword(keywordObj, brand, targetCategory, newStyleId);
    }
    const fallback = TEMPLATE_DEFAULT_CONTENT[newStyleId] || {};
    return { ...fallback, styleId: newStyleId, category: targetCategory };
  }

  // 2. Extract clean base topic without cross-category pollution
  const rawSource = currentPost.cleanTopic || currentPost.headline || currentPost.role || currentPost.topic || 'AI Development Services';
  const baseTopic = extractCoreTopic(rawSource);
  const cleanTitle = formatKeywordTitle(baseTopic);
  const domain = detectTopicDomain(baseTopic);
  const seniority = estimateSeniorityAndSalary(baseTopic);

  const prevCategory = currentPost.category || 'services';
  const isCategorySwitch = prevCategory !== targetCategory;

  // Base adapted object preserving brand and media context
  const adapted = {
    ...currentPost,
    styleId: newStyleId || (targetCategory === 'hiring' ? 'hiring-master-1080' : (targetCategory === 'festival' ? 'festival-universal-1080' : 'signature-orange-1080')),
    formatId: 'instagram-square',
    category: targetCategory,
    cleanTopic: baseTopic,
    isCustomized: true,
    companyName: brand.companyName || currentPost.companyName || 'InfiniteTech AI',
    websiteUrl: brand.websiteUrl || currentPost.websiteUrl || 'www.infinitetechai.com',
    phone: brand.phone || currentPost.phone || '+91-9884777171',
    email: brand.email || currentPost.email || 'contact@infinitetechai.com',
    footerStyle: 'wave',
    topStyle: 'wave'
  };

  // 3. Category Adaptation Pipelines

  // ── A. HIRING CATEGORY (hiring-01 to hiring-15) ──
  if (targetCategory === 'hiring') {
    const roleCandidate = cleanTitle.includes('Engineer') || cleanTitle.includes('Developer') || cleanTitle.includes('Architect') || cleanTitle.includes('Lead')
      ? cleanTitle
      : `Senior ${cleanTitle} Architect`;

    adapted.role = currentPost.role && !isCategorySwitch ? currentPost.role : roleCandidate;
    adapted.roleTitle = adapted.role;
    adapted.headline = `WE ARE HIRING: ${adapted.role}`;
    adapted.headlinePrefix = "WE'RE HIRING";
    adapted.tagline = brand.companyName ? `Join ${brand.companyName}'s high-impact team building next-generation platforms.` : `Join a high-impact team building next-generation platforms.`;
    adapted.description = `We are seeking an exceptional ${adapted.role} to lead key initiatives and drive technical excellence.`;
    adapted.experience = !isCategorySwitch ? (currentPost.experience || null) : null;
    adapted.salary = !isCategorySwitch ? (currentPost.salary || null) : null;
    adapted.fresherSalary = null;
    adapted.location = !isCategorySwitch ? (currentPost.location || null) : null;
    adapted.employmentType = !isCategorySwitch ? (currentPost.employmentType || null) : null;
    adapted.openings = null;
    adapted.qualification = null;
    adapted.techStack = (currentPost.techStack && currentPost.techStack.length >= 4 && !isCategorySwitch)
      ? currentPost.techStack
      : domain.techStack.slice(0, 8);
    adapted.requirements = (Array.isArray(currentPost.requirements) && currentPost.requirements.length > 0 && !isCategorySwitch)
      ? currentPost.requirements
      : (Array.isArray(currentPost.keyPoints) && currentPost.keyPoints.length > 0 && !isCategorySwitch)
        ? currentPost.keyPoints
        : domain.requirements.slice(0, 6);
    adapted.keyPoints = adapted.requirements;
    adapted.cta = 'Apply Now — Fast-Track Review →';
    return adapted;
  }

  // ── B. PRODUCT CATEGORY (product-01 to product-10) ──
  if (targetCategory === 'product') {
    if (currentPost.source === 'groq') {
      adapted.headline = currentPost.headline || adapted.headline;
      adapted.headlinePrefix = currentPost.headlinePrefix || 'PRODUCT LAUNCH';
      adapted.productName = currentPost.productName || null;
      adapted.tagline = currentPost.tagline || currentPost.subheadline || '';
      adapted.description = currentPost.description || '';
      adapted.features = Array.isArray(currentPost.features) ? currentPost.features : [];
      adapted.keyPoints = Array.isArray(currentPost.keyPoints) ? currentPost.keyPoints : [];
      adapted.targetAudience = currentPost.targetAudience || '';
      adapted.visualType = currentPost.visualType || '';
      adapted.cta = deriveContextualProductCta(currentPost.topic || currentPost.headline || baseTopic, currentPost.cta);
      return adapted;
    }

    adapted.headline = isCategorySwitch ? baseTopic : (currentPost.headline ? extractCoreTopic(currentPost.headline) : baseTopic);
    adapted.headlinePrefix = currentPost.headlinePrefix || 'PRODUCT LAUNCH';
    adapted.productName = currentPost.productName || (isCategorySwitch ? null : currentPost.productName);
    adapted.tagline = currentPost.tagline || 'Innovative Solutions Engineered for Scale';
    adapted.description = currentPost.description || (brand.companyName
      ? `Deploy high-impact workflows with ${brand.companyName}. Delivering secure, scalable systems that turn strategic vision into measurable efficiency.`
      : 'Deploy high-impact workflows with next-generation platforms that deliver measurable operational efficiency.');

    adapted.features = Array.isArray(currentPost.features) && currentPost.features.length > 0 && !isCategorySwitch
      ? currentPost.features
      : (Array.isArray(currentPost.keyPoints) && currentPost.keyPoints.length > 0 && !isCategorySwitch
        ? currentPost.keyPoints.map(p => ({ title: String(p).split(/[:–—]/)[0] || '', desc: String(p).split(/[:–—]/).slice(1).join(' ') || '' }))
        : (isCategorySwitch ? [] : domain.productFeatures.map(f => ({ title: f.title, desc: f.desc }))));

    adapted.keyPoints = adapted.features.map(f => f.desc ? `${f.title}: ${f.desc}` : f.title);
    adapted.targetAudience = currentPost.targetAudience || '';
    adapted.visualType = currentPost.visualType || '';
    adapted.cta = deriveContextualProductCta(baseTopic, currentPost.cta || 'Explore Platform Demo →');
    return adapted;
  }

  // ── C. FESTIVAL CATEGORY (festival-01 to festival-10) ──
  if (targetCategory === 'festival') {
    const topicLower = (baseTopic || '').toLowerCase();
    const isDiwali = /diwali|deepavali|light/i.test(topicLower);
    const hasGroqFestival = currentPost.source === 'groq' && currentPost.category === 'festival' && currentPost.headline;
    const cleanFestName = String(baseTopic || '')
      .replace(/^(happy|merry|warm|wishing\s+you\s+a|festival\s+greetings\s+for)\s+/i, '')
      .replace(/\b(poster|post|greeting|greetings|wishes|celebration|celebrations|festival|festive|occasion)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const isServiceLeak = /\b(ai\s+development|ai\s+systems?|custom\s+ai|automation|chatbots?|software\s+development|our\s+capabilities|get\s+a?\s*free\s+quote)\b/i;

    const festiveTitle = (hasGroqFestival && !isServiceLeak.test(currentPost.headline))
      ? currentPost.headline
      : (cleanFestName ? `Wishing You a Joyous ${cleanFestName}` : 'Warm Festive Greetings');
    const festiveWishes = (hasGroqFestival && currentPost.description && !isServiceLeak.test(currentPost.description))
      ? currentPost.description
      : (cleanFestName
        ? `Warm wishes on ${cleanFestName}—celebrating togetherness, gratitude, and shared joy with our community.`
        : 'Warm wishes from our team—celebrating togetherness, gratitude, and shared joy with our community.');

    const existingPts = (Array.isArray(currentPost.keyPoints) && currentPost.keyPoints.length > 0 ? currentPost.keyPoints : (Array.isArray(currentPost.points) ? currentPost.points : []))
      .filter(p => p && !isServiceLeak.test(String(p)))
      .slice(0, 3);

    adapted.styleId = 'festival-universal-1080';
    adapted.headline = festiveTitle;
    adapted.headlinePrefix = (hasGroqFestival && currentPost.headlinePrefix && !isServiceLeak.test(currentPost.headlinePrefix))
      ? currentPost.headlinePrefix
      : (cleanFestName ? `${cleanFestName.toUpperCase()} GREETINGS` : 'WARM WISHES');
    adapted.tagline = festiveWishes;
    adapted.description = festiveWishes;
    adapted.serviceName = null;
    adapted.deliverables = [];
    adapted.keyPoints = existingPts.length >= 2 ? existingPts : [
      cleanFestName ? `Joy, Peace & ${cleanFestName} Blessings` : 'Abundant Joy, Peace & Prosperity',
      'Celebrating Togetherness & Gratitude',
      brand.companyName ? `Warm Wishes from ${brand.companyName}` : 'Warm Wishes from Our Team'
    ];
    adapted.points = adapted.keyPoints;
    adapted.cta = (hasGroqFestival && currentPost.cta && !/\b(quote|demo|consult|hire|apply)\b/i.test(currentPost.cta))
      ? currentPost.cta
      : 'Celebrate With Us';
    adapted.footerStyle = 'lights';
    adapted.topStyle = 'lights';
    return adapted;
  }

  // ── D. SERVICES & SOLUTIONS CATEGORY ──
  if (targetCategory === 'services') {
    const existingHl = (currentPost.headline || '').trim();
    const isOldGenericWhy = /why ai-first|accelerate growth with why/i.test(existingHl);
    if (existingHl && !isOldGenericWhy && !isCategorySwitch) {
      adapted.headline = existingHl;
    } else {
      const formattedTitle = formatKeywordTitle(baseTopic);
      adapted.headline = /services?$/i.test(formattedTitle)
        ? formattedTitle
        : `${formattedTitle} Services`;
    }
    adapted.serviceName = adapted.headline;
    adapted.headlinePrefix = 'SERVICES & SOLUTIONS';
    adapted.supportingHeading = currentPost.supportingHeading || deriveDynamicSectionHeading(baseTopic, adapted.headline);
    adapted.tagline = adapted.supportingHeading;
    adapted.description = currentPost.description || `We design, build, and operate resilient enterprise systems that cut operating costs and multiply business velocity.`;
    const candDeliverables = (currentPost.deliverables && currentPost.deliverables.length > 0 && !isCategorySwitch)
      ? currentPost.deliverables
      : (currentPost.points && currentPost.points.length > 0 && !isCategorySwitch)
      ? currentPost.points
      : (currentPost.keyPoints && currentPost.keyPoints.length > 0 && !isCategorySwitch)
      ? currentPost.keyPoints
      : domain.deliverables.slice(0, 7);
    adapted.deliverables = candDeliverables.slice(0, 7);
    adapted.points = adapted.deliverables;
    adapted.keyPoints = adapted.deliverables;
    // Strip any stale hiring-only fields so Services never leaks recruitment state
    delete adapted.role;
    delete adapted.roleTitle;
    delete adapted.job_title;
    delete adapted.experience;
    delete adapted.fresherSalary;
    delete adapted.salary;
    delete adapted.jobType;
    delete adapted.employment_type;
    delete adapted.workMode;
    delete adapted.work_mode;
    delete adapted.location;
    delete adapted.techStack;
    delete adapted.required_skills;
    delete adapted.skills_source;
    delete adapted.skills_are_suggested;
    delete adapted.hr_email;
    delete adapted.apply_heading;
    delete adapted.apply_prompt;
    delete adapted.apply_subject_note;

    const rawCta = String(currentPost.cta || '').trim();
    const isHiringCta = /\b(apply\s*now|send\s*(?:your\s*)?(?:cv|resume)|join\s*our\s*team)\b/i.test(rawCta);
    adapted.cta = (!rawCta || isHiringCta || isCategorySwitch) ? 'GET A FREE QUOTE' : rawCta;
    adapted.quote = currentPost.quote || "DON'T JUST RUN A BUSINESS. BUILD AN INTELLIGENT ONE.";
    adapted.phone = currentPost.phone || brand.phone || '+91-9884777171';
    adapted.website = currentPost.website || brand.websiteUrl || 'www.infinitetechai.com';
    return adapted;
  }

  // ── E. EDUCATION & CAMPUS CATEGORY ──
  if (targetCategory === 'education') {
    adapted.headline = `${cleanTitle} Fellowship & Campus Program 2026-27`;
    adapted.headlinePrefix = 'CAMPUS & ACADEMY';
    adapted.kicker = 'APPLICATIONS OPEN';
    adapted.status = 'Cohort Open • 2026 Batch';
    adapted.months = '6 Months Intensive';
    adapted.tagline = 'Master production-grade engineering and distributed systems with industry architects.';
    adapted.description = 'Rigorous hands-on curriculum, real client capstone projects, and placement acceleration for engineering graduates.';
    adapted.keyPoints = [
      'Full Stack Architecture & Cloud Deployment',
      'Real-World Production Capstone Project',
      'Dedicated 1-on-1 Mentorship from Tech Leads',
      'Verified Industry Certification & Fast-Track Interviews'
    ];
    adapted.techStack = ['Python', 'Kubernetes', 'AWS', 'Docker', 'React', 'Node.js'];
    adapted.cta = 'Enroll in Fellowship →';
    return adapted;
  }

  // ── F. CAREER ROADMAP CATEGORY ──
  if (targetCategory === 'career-roadmap') {
    const roleName = cleanTitle.replace(/Engineer.*/i, 'Engineer');
    adapted.headline = `Life of a ${roleName} (0 to 10+ Years)`;
    adapted.headlinePrefix = 'CAREER ROADMAP';
    adapted.tagline = 'The Evolution from Junior Troubleshooter to Enterprise Principal Architect.';
    adapted.description = 'Navigate every stage of your engineering journey with clear skill milestones, salary benchmarks, and architectural responsibilities.';
    adapted.stages = domain.stages;
    adapted.keyPoints = [
      'Foundation: Master core protocols, containers & scripting',
      'Mid-Level: Own production deployments, IaC & reliability',
      'Senior: Architect fault-tolerant distributed cloud fabrics',
      'Principal: Define architectural standards & guide engineering culture'
    ];
    adapted.cta = 'Explore Career Ladders →';
    return adapted;
  }

  // ── G. KNOWLEDGE / COMMON INSIGHTS (common-01 to common-30) ──
  adapted.headline = isCategorySwitch ? baseTopic : (currentPost.headline ? extractCoreTopic(currentPost.headline) : baseTopic);
  adapted.headlinePrefix = 'STRATEGIC BRAND INSIGHTS';
  adapted.tagline = 'The Shift from Manual Overhead to Autonomous Intelligence';

  // Sanitize description: clear festival blessings or hiring blurb
  const isContaminatedDesc = /wishing you and your loved ones|we are looking for|we are seeking|immediate joiner/i.test(currentPost.description || '');
  if (isContaminatedDesc || isCategorySwitch || !currentPost.description) {
    adapted.description = 'Traditional infrastructure scaling hits hard limits. InfiniteTech AI deploys autonomous agentic workflows that eliminate manual bottlenecks. Our systems self-heal and provision in seconds, ensuring your enterprise scales with zero friction.';
  } else {
    adapted.description = currentPost.description;
  }

  // Common Key Points (4 clear insight cards with Bold Title : Explanation)
  if (!currentPost.keyPoints || currentPost.keyPoints.length < 4 || isCategorySwitch) {
    adapted.keyPoints = [
      'Autonomous Agents: Eliminate manual provisioning latency entirely across enterprise clusters.',
      'Self-Healing Resilience: Guarantee 99.99% uptime autonomously through real-time health checks.',
      'Agentic Workflows: Dynamically optimize distributed resource allocation with sub-10ms latency.',
      'Predictive Telemetry: Prevent costly enterprise downtime and resource waste before failures occur.'
    ];
  }

  // Before & After Templates (common-21 to common-30)
  if (isBeforeAfter) {
    if (!adapted.beforePoints || adapted.beforePoints.length === 0 || isCategorySwitch) {
      adapted.beforePoints = [
        'Manual revisions and slow turnaround cycles lag behind market demand',
        'Fragmented toolchains and unpredictable operational overhead',
        'Inconsistent delivery without enterprise-grade security standards'
      ];
    }
    if (!adapted.afterPoints || adapted.afterPoints.length === 0 || isCategorySwitch) {
      adapted.afterPoints = [
        `Automate ${cleanTitle} with sub-second execution velocity`,
        'Unified end-to-end platform with 99.99% uptime guarantee',
        '3x productivity surge backed by verified domain engineering'
      ];
    }
    adapted.beforeTitle = 'BEFORE: MANUAL FRICTION';
    adapted.afterTitle = 'AFTER: AI VELOCITY';
    if (!adapted.beforeImage) adapted.beforeImage = '/images_ai/software%20development/pexels-ketut-subiyanto-4623179.jpg';
    if (!adapted.afterImage) adapted.afterImage = '/images_ai/software%20development/pexels-mikhail-nilov-7988742.jpg';
  }

  adapted.cta = 'Read Architecture Blueprint →';
  return adapted;
}
