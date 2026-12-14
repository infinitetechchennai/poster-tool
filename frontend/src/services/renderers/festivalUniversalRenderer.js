/**
 * Universal Festival Poster Renderer (1080 × 1080 px)
 *
 * ONE reusable template supporting all festivals and celebrations worldwide.
 * Dynamically adapts palette, background decorations, cultural vector emblem,
 * and typography while preserving InfiniteTech AI branding, layout hierarchy,
 * pan/zoom photo controls, and Brand Settings contact details.
 */

import { drawRoundRect } from '../../utils/textLayout';

/**
 * Dynamically derives a cultural palette & motif from the festival name/context
 * without hardcoding any festival's greeting text or content.
 */
export function resolveFestivalVisualTheme(post = {}, topic = '') {
  const combined = `${topic || ''} ${post?.topic || ''} ${post?.headline || ''} ${post?.description || ''} ${post?.visualType || ''} ${post?.imagePrompt || ''}`.toLowerCase();

  if (/\b(independence\s*day|republic\s*day|tricolour|tricolor)\b/.test(combined)) {
    return {
      motif: 'sparkle',
      bgTint: '#FFFDF8',
      primary: '#EA580C',
      secondary: '#15803D',
      accentSoft: 'rgba(234, 88, 12, 0.10)',
      headlineDark: '#1E3A8A',
      footerBg: '#14532D',
      eyebrowDefault: 'NATIONAL PRIDE'
    };
  }
  if (/\b(women'?s\s*day|international\s*women|empowerment)\b/.test(combined)) {
    return {
      motif: 'colors',
      bgTint: '#FDF7FA',
      primary: '#BE185D',
      secondary: '#7C3AED',
      accentSoft: 'rgba(190, 24, 93, 0.10)',
      headlineDark: '#3B0764',
      footerBg: '#581C87',
      eyebrowDefault: "WOMEN'S DAY"
    };
  }
  if (/\b(teachers?'?\s*day|educators?|mentors?)\b/.test(combined)) {
    return {
      motif: 'sparkle',
      bgTint: '#F7FBFA',
      primary: '#0F766E',
      secondary: '#EA580C',
      accentSoft: 'rgba(15, 118, 110, 0.11)',
      headlineDark: '#0F172A',
      footerBg: '#0F172A',
      eyebrowDefault: "TEACHERS' DAY"
    };
  }
  if (/\b(environment\s*day|earth\s*day|biodiversity|ecological|planet)\b/.test(combined)) {
    return {
      motif: 'harvest',
      bgTint: '#F7FBF7',
      primary: '#15803D',
      secondary: '#0F766E',
      accentSoft: 'rgba(21, 128, 61, 0.11)',
      headlineDark: '#14532D',
      footerBg: '#14532D',
      eyebrowDefault: 'PLANET & SUSTAINABILITY'
    };
  }
  if (/\b(baisakhi|vaisakhi|punjabi\s*new\s*year)\b/.test(combined)) {
    return {
      motif: 'harvest',
      bgTint: '#FFFDF6',
      primary: '#D97706',
      secondary: '#BE185D',
      accentSoft: 'rgba(217, 119, 6, 0.12)',
      headlineDark: '#4A044E',
      footerBg: '#831843',
      eyebrowDefault: 'HARVEST CELEBRATION'
    };
  }
  if (/\b(navratri|durga|garba|dandiya|dussehra)\b/.test(combined)) {
    return {
      motif: 'lights',
      bgTint: '#FFFBF2',
      primary: '#EA580C',
      secondary: '#166534',
      accentSoft: 'rgba(234, 88, 12, 0.12)',
      headlineDark: '#7C2D12',
      footerBg: '#14532D',
      eyebrowDefault: 'FESTIVE DEVOTION'
    };
  }
  if (/\b(vinayagar|ganesh|chaturthi|ganesha)\b/.test(combined)) {
    return {
      motif: 'lights',
      bgTint: '#FFFBF4',
      primary: '#D97706',
      secondary: '#9A3412',
      accentSoft: 'rgba(217, 119, 6, 0.12)',
      headlineDark: '#431407',
      footerBg: '#7C2D12',
      eyebrowDefault: 'AUSPICIOUS GREETINGS'
    };
  }
  if (/\b(tamil\s*new\s*year|puthandu)\b/.test(combined)) {
    return {
      motif: 'harvest',
      bgTint: '#FFFDF5',
      primary: '#EA580C',
      secondary: '#15803D',
      accentSoft: 'rgba(234, 88, 12, 0.12)',
      headlineDark: '#1C1917',
      footerBg: '#14532D',
      eyebrowDefault: 'TAMIL NEW YEAR'
    };
  }
  if (/\b(onam|pookalam|sadya)\b/.test(combined)) {
    return {
      motif: 'harvest',
      bgTint: '#FFFDF6',
      primary: '#CA8A04',
      secondary: '#15803D',
      accentSoft: 'rgba(202, 138, 4, 0.12)',
      headlineDark: '#1C1917',
      footerBg: '#14532D',
      eyebrowDefault: 'ONAM GREETINGS'
    };
  }
  if (/\b(eid|ramadan|ramzan|iftar|crescent|muharram)\b/.test(combined)) {
    return {
      motif: 'crescent',
      bgTint: '#F4FBF8',
      primary: '#0F766E',
      secondary: '#D97706',
      accentSoft: 'rgba(15, 118, 110, 0.12)',
      headlineDark: '#0F172A',
      footerBg: '#064E3B',
      eyebrowDefault: 'WARM GREETINGS'
    };
  }
  if (/\b(diwali|deepavali|deepawali|diya|lantern|karthigai|hanukkah|candle|flame|lamp|festival of lights)\b/.test(combined)) {
    return {
      motif: 'lights',
      bgTint: '#FFFBF2',
      primary: '#D97706',
      secondary: '#B45309',
      accentSoft: 'rgba(245, 158, 11, 0.14)',
      headlineDark: '#1F2937',
      footerBg: '#7C2D12',
      eyebrowDefault: 'FESTIVAL OF LIGHTS'
    };
  }
  if (/\b(moon|starlight)\b/.test(combined)) {
    return {
      motif: 'crescent',
      bgTint: '#F4FBF8',
      primary: '#0F766E',
      secondary: '#D97706',
      accentSoft: 'rgba(15, 118, 110, 0.12)',
      headlineDark: '#0F172A',
      footerBg: '#064E3B',
      eyebrowDefault: 'WARM GREETINGS'
    };
  }
  if (/\b(holi|rangoli|songkran|baisakhi|blossom|spring|carnival|confetti|festival of colors|festival of colours)\b/.test(combined)) {
    return {
      motif: 'colors',
      bgTint: '#FFF9FB',
      primary: '#DB2777',
      secondary: '#F59E0B',
      accentSoft: 'rgba(219, 39, 119, 0.12)',
      headlineDark: '#1E1B4B',
      footerBg: '#701A75',
      eyebrowDefault: 'FESTIVE CELEBRATION'
    };
  }
  if (/\b(pongal|onam|sankranti|makar|harvest|ugadi|vishu|bihu|thanksgiving|lohri|autumn|sun|solstice|solar|grain|floral|marigold)\b/.test(combined)) {
    return {
      motif: 'harvest',
      bgTint: '#FFFDF5',
      primary: '#EA580C',
      secondary: '#15803D',
      accentSoft: 'rgba(234, 88, 12, 0.12)',
      headlineDark: '#1C1917',
      footerBg: '#14532D',
      eyebrowDefault: 'HARVEST CELEBRATION'
    };
  }
  if (/\b(christmas|xmas|yuletide|santa|winter|snow|pine)\b/.test(combined)) {
    return {
      motif: 'winter',
      bgTint: '#F8FBF9',
      primary: '#B91C1C',
      secondary: '#15803D',
      accentSoft: 'rgba(185, 28, 28, 0.11)',
      headlineDark: '#0F172A',
      footerBg: '#14532D',
      eyebrowDefault: 'SEASON’S GREETINGS'
    };
  }
  if (/\b(new year|2026|2027|2028|countdown|anniversary|fireworks|lunar|milestone)\b/.test(combined)) {
    return {
      motif: 'sparkle',
      bgTint: '#F8FAFF',
      primary: '#1D4ED8',
      secondary: '#D97706',
      accentSoft: 'rgba(29, 78, 216, 0.11)',
      headlineDark: '#0F172A',
      footerBg: '#1E3A8A',
      eyebrowDefault: 'CELEBRATION GREETINGS'
    };
  }

  // Universal celebration fallback for any other global festival or occasion
  return {
    motif: 'universal',
    bgTint: '#FAFCFC',
    primary: '#018A83',
    secondary: '#EC7026',
    accentSoft: 'rgba(1, 138, 131, 0.11)',
    headlineDark: '#111C2D',
    footerBg: '#018A83',
    eyebrowDefault: 'WARM WISHES'
  };
}

const SERVICE_OR_SALES_RE = /\b(ai\s+development\s+services|ai\s+systems?|custom\s+ai|intelligent\s+automation|automation\s+workflows?|chatbots?|virtual\s+assistants?|inventory\s+optimization|predictive\s+solutions?|business\s+operations|software\s+development|our\s+capabilities|get\s+a?\s*free\s+quote|book\s+a\s+demo|schedule\s+a\s+call|contact\s+sales|buy\s+now|apply\s+now|consulting\s+services)\b/i;

function extractFestivalTitle(post = {}) {
  const raw = String(post?.topic || post?.original_keyword || post?.festiveTitle || '').trim();
  if (!raw || SERVICE_OR_SALES_RE.test(raw)) return '';
  const cleaned = raw
    .replace(/^(happy|merry|warm|wishing\s+you\s+a|festival\s+greetings\s+for)\s+/i, '')
    .replace(/\b(poster|post|greeting|greetings|wishes|celebration|celebrations|festival|festive|occasion)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

function sanitizeFestivalContent(post = {}, theme = {}) {
  const festivalTitle = extractFestivalTitle(post);
  const rawHeadline = String(post?.headline || '').trim();
  const headline = (!rawHeadline || SERVICE_OR_SALES_RE.test(rawHeadline))
    ? (festivalTitle ? `Wishing You a Joyous ${festivalTitle}` : 'Warm Festive Greetings')
    : rawHeadline;

  const rawEyebrow = String(post?.headlinePrefix || '').trim();
  const eyebrow = (!rawEyebrow || SERVICE_OR_SALES_RE.test(rawEyebrow))
    ? (festivalTitle ? `${festivalTitle.toUpperCase()} GREETINGS` : theme.eyebrowDefault)
    : rawEyebrow.toUpperCase();

  const rawDesc = String(post?.description || post?.tagline || post?.keyMessage || '').trim();
  const desc = (!rawDesc || SERVICE_OR_SALES_RE.test(rawDesc))
    ? (festivalTitle
      ? `Warm wishes on ${festivalTitle} from our team—celebrating togetherness, gratitude, and shared joy.`
      : 'Sending warm wishes for peace, joy, and shared celebration from our entire team.')
    : rawDesc;

  const rawPoints = Array.isArray(post?.keyPoints) && post.keyPoints.length > 0
    ? post.keyPoints
    : (Array.isArray(post?.points) && post.points.length > 0 ? post.points : (Array.isArray(post?.badges) ? post.badges : []));
  let highlights = rawPoints
    .map(p => (typeof p === 'object' && p !== null ? (p.title || p.desc || String(p)) : String(p || '')).replace(/^[\s•✓✔\-*]+/, '').trim())
    .filter(p => p && !SERVICE_OR_SALES_RE.test(p))
    .slice(0, 3);
  if (highlights.length === 0) {
    highlights = [
      'Wishing You Joy and Peace',
      'Celebrating Togetherness and Shared Gratitude',
      'Warm Greetings from Our Team'
    ];
  }

  const rawCta = String(post?.cta || '').trim();
  const festCtas = ['Celebrate Together', 'Share the Festive Joy', 'Spread Happiness', 'Join the Celebration'];
  const ctaIdx = Array.from(festivalTitle || rawHeadline || '').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % festCtas.length;
  const cta = (!rawCta || SERVICE_OR_SALES_RE.test(rawCta) || /\b(quote|demo|pricing|consult|hire|apply)\b/i.test(rawCta))
    ? festCtas[ctaIdx]
    : rawCta;

  const rawSec = String(post?.secondaryMessage || post?.keyMessage || '').trim();
  const secondaryMessage = (!rawSec || SERVICE_OR_SALES_RE.test(rawSec) || rawSec.toLowerCase() === desc.toLowerCase())
    ? (festivalTitle
      ? `Warmest wishes for ${festivalTitle}—may this occasion bring lasting joy, unity, and bright moments.`
      : 'May this special occasion bring warmth, togetherness, and memorable moments to you and your loved ones.')
    : rawSec;

  return { eyebrow, headline, desc, highlights, cta, secondaryMessage };
}

function wrapLines(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function drawCulturalDecorations(ctx, W, H, theme, circleMeta = null) {
  ctx.save();
  const isLandscape = Boolean(circleMeta?.isLandscape);
  const isStory = Boolean(circleMeta?.isStory);
  const isPortrait = Boolean(circleMeta?.isPortrait);
  const footerY = circleMeta?.footerY || (H - 88);

  const glowCx = circleMeta ? circleMeta.cx : 840;
  const glowCy = circleMeta ? circleMeta.cy : 480;
  // Soft radial glow top-right behind circular frame
  const grad = ctx.createRadialGradient(glowCx, glowCy, 40, glowCx, glowCy, isLandscape ? 380 : 480);
  grad.addColorStop(0, theme.accentSoft);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Diagonal celebratory corner geometry (right edge)
  const topDiagX = isLandscape
    ? Math.round(circleMeta.cx - circleMeta.outerR * 0.25)
    : (isStory ? Math.round(W * 0.68) : (isPortrait ? 750 : 760));
  const topDiagY = isLandscape
    ? Math.round(circleMeta.cy - 22)
    : (isStory ? Math.round(circleMeta.cy - circleMeta.outerR * 0.18) : (isPortrait ? circleMeta.cy - 55 : 430));
  const botDiagTopY = isLandscape
    ? Math.round(circleMeta.cy + 50)
    : (isStory ? Math.round(circleMeta.cy + circleMeta.outerR * 0.12) : (isPortrait ? circleMeta.cy + 75 : 560));
  const botDiagBotY = (isLandscape || isStory) ? footerY : (isPortrait ? botDiagTopY + 430 : 990);
  const botDiagX = isLandscape
    ? Math.round(circleMeta.cx - circleMeta.outerR * 0.42)
    : (isStory ? Math.round(W * 0.56) : (isPortrait ? 730 : 740));

  ctx.fillStyle = theme.primary;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(topDiagX, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, topDiagY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.secondary;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(W, botDiagTopY);
  ctx.lineTo(W, botDiagBotY);
  ctx.lineTo(botDiagX, botDiagBotY);
  ctx.closePath();
  ctx.fill();

  // Subtle decorative motif accents around circular visual
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = theme.secondary;
  ctx.lineWidth = 2.5;
  const arcCx = isLandscape
    ? circleMeta.cx + 12
    : (isStory ? circleMeta.cx : (isPortrait ? circleMeta.cx + 26 : 840));
  const arcCy = circleMeta ? circleMeta.cy : 485;
  const arcBaseR = isLandscape
    ? circleMeta.outerR + 26
    : (isStory ? circleMeta.outerR + 24 : (isPortrait ? circleMeta.outerR + 42 : 290));
  const arcStep = isLandscape ? 16 : (isStory ? 16 : (isPortrait ? 10 : 26));
  const arcStart = isStory ? Math.PI * 0.78 : Math.PI * 0.65;
  const arcEnd = isStory ? Math.PI * 1.24 : (isLandscape ? Math.PI * 1.28 : Math.PI * 1.45);
  for (let r = 1; r <= 3; r++) {
    ctx.beginPath();
    ctx.arc(arcCx, arcCy, arcBaseR + r * arcStep, arcStart, arcEnd);
    ctx.stroke();
  }

  // Sparkle / confetti dots matching cultural theme (positioned clear of headlines)
  const accents = theme.motif === 'colors'
    ? ['#DB2777', '#F59E0B', '#0EA5E9', '#10B981', '#8B5CF6']
    : [theme.primary, theme.secondary, theme.primary];
  const dots = isLandscape
    ? [
      [710, 92, 6], [755, 138, 4.5], [685, 410, 5],
      [140, 488, 4.5], [520, 495, 6]
    ]
    : (isStory
      ? [
        [130, 680, 6], [175, 735, 4.5], [935, 665, 6],
        [905, 1025, 5], [140, 1465, 5], [935, 1490, 6]
      ]
      : [
        [520, 120, 7], [585, 165, 5], [470, 210, 4],
        [100, 840, 6], [160, 880, 4], [540, 830, 8]
      ]);
  dots.forEach(([x, y, rad], idx) => {
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = accents[idx % accents.length];
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawCulturalVectorEmblem(ctx, cx, cy, r, theme) {
  ctx.save();
  // Gradient circle backdrop
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, theme.primary);
  g.addColorStop(1, theme.secondary);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  if (theme.motif === 'crescent') {
    // Crescent moon & star
    ctx.beginPath();
    ctx.arc(cx - 10, cy, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.primary;
    ctx.beginPath();
    ctx.arc(cx + 22, cy - 12, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, cx + 56, cy - 42, 5, 22, 9);
  } else if (theme.motif === 'lights') {
    // Stylized glowing diya / lamp
    ctx.beginPath();
    ctx.moveTo(cx - 85, cy + 15);
    ctx.quadraticCurveTo(cx, cy + 95, cx + 85, cy + 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 95);
    ctx.quadraticCurveTo(cx + 38, cy - 30, cx, cy + 5);
    ctx.quadraticCurveTo(cx - 38, cy - 30, cx, cy - 95);
    ctx.fill();
  } else if (theme.motif === 'harvest') {
    // Radiant floral / sun mandala
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme.motif === 'colors') {
    // Multi-color festive burst
    const hues = ['#FEF08A', '#67E8F9', '#F9A8D4', '#86EFAC', '#FDBA74'];
    hues.forEach((c, i) => {
      const ang = (i * Math.PI * 2) / hues.length;
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 52, cy + Math.sin(ang) * 52, 42, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Starburst / celebration emblem (winter, sparkle, universal)
    drawStar(ctx, cx, cy, 8, 86, 32);
    ctx.fillStyle = '#FEF08A';
    drawStar(ctx, cx - 72, cy - 68, 4, 18, 6);
    drawStar(ctx, cx + 76, cy + 62, 4, 16, 5);
  }
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fill();
}

export function renderFestivalUniversalPoster1080({
  ctx,
  width = 1080,
  height = 1080,
  post = {},
  brand = {},
  logoImg = null,
  photoImg = null
}) {
  const W = width;
  const H = height;
  const isLandscape = W > H * 1.15;
  const isStory = H >= W * 1.6;
  const isPortrait = H > W * 1.1 && !isStory;
  const theme = resolveFestivalVisualTheme(post, post?.topic || post?.headline);
  const footerH = isLandscape ? 60 : (isStory ? 100 : 88);
  const footerY = H - footerH;

  const isXLandscape = isLandscape && H >= 650;
  const portraitCircleCx = 820;
  const portraitCircleCy = Math.round(H * 0.425);
  const portraitOuterR = 225;
  const landscapeCircleCx = Math.round(W * 0.80);
  const landscapeCircleCy = Math.round(footerY * 0.42);
  const landscapeOuterR = Math.round(Math.min(isXLandscape ? 172 : 162, footerY * 0.29));
  const storyCircleCx = Math.round(W / 2);
  const storyOuterR = 248;
  const estStoryCircleCy = 850;

  // 1. Background & cultural geometry
  ctx.fillStyle = theme.bgTint;
  ctx.fillRect(0, 0, W, H);
  drawCulturalDecorations(
    ctx,
    W,
    H,
    theme,
    isLandscape
      ? { cx: landscapeCircleCx, cy: landscapeCircleCy, outerR: landscapeOuterR, isLandscape: true, footerY }
      : (isStory
        ? { cx: storyCircleCx, cy: estStoryCircleCy, outerR: storyOuterR, isStory: true, footerY }
        : (isPortrait
          ? { cx: portraitCircleCx, cy: portraitCircleCy, outerR: portraitOuterR, isPortrait: true, footerY }
          : null))
  );

  // 2. Top-Left InfiniteTech AI Logo
  const leftX = isLandscape ? 52 : 64;
  const logoY = isLandscape ? 22 : (isPortrait ? 60 : 52);
  if (logoImg && logoImg.width > 0) {
    const maxW = isLandscape ? 210 : 240;
    const maxH = isLandscape ? 50 : 64;
    const scale = Math.min(maxW / logoImg.width, maxH / logoImg.height);
    ctx.drawImage(logoImg, leftX, logoY, logoImg.width * scale, logoImg.height * scale);
  } else {
    ctx.font = `800 ${isLandscape ? 20 : 26}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = theme.primary;
    ctx.textAlign = 'left';
    ctx.fillText(brand?.companyName || 'INFINITE TECH AI', leftX, logoY + 34);
  }

  const content = sanitizeFestivalContent(post, theme);

  // 3. Eyebrow Pill
  const eyebrow = content.eyebrow;
  const ebY = isLandscape ? 86 : (isPortrait ? 172 : (isStory ? 164 : 152));
  const ebH = isLandscape ? 28 : (isPortrait ? 38 : 34);
  ctx.font = `800 ${isLandscape ? 12 : 14}px Inter, system-ui, sans-serif`;
  const ebW = Math.min(380, Math.ceil(ctx.measureText(eyebrow).width + 36));
  ctx.fillStyle = theme.accentSoft;
  drawRoundRect(ctx, leftX, ebY, ebW, ebH, ebH / 2);
  ctx.fill();
  ctx.fillStyle = theme.primary;
  ctx.textAlign = 'left';
  ctx.fillText(eyebrow, leftX + 18, ebY + (isLandscape ? 18 : (isPortrait ? 24 : 22)));

  // 4. Festival Greeting Headline
  const headline = content.headline;
  const maxTextW = isLandscape ? 635 : (isStory ? W - leftX * 2 : (isPortrait ? 468 : 500));
  let hlFont = isLandscape ? (isXLandscape ? 44 : 42) : (isStory ? 64 : (isPortrait ? 56 : 50));
  const minHlFont = isLandscape ? 28 : 34;
  let hlLines = [];
  while (hlFont >= minHlFont) {
    ctx.font = `900 ${hlFont}px Inter, system-ui, sans-serif`;
    hlLines = wrapLines(ctx, headline, maxTextW, isLandscape ? 3 : 4);
    if (hlLines.length <= (isLandscape ? 2 : 3)) break;
    hlFont -= 3;
  }
  ctx.font = `900 ${hlFont}px Inter, system-ui, sans-serif`;
  const hlLineH = Math.round(hlFont * (isPortrait ? 1.18 : 1.15));
  let curY = isLandscape ? 156 : (isStory ? 276 : (isPortrait ? 272 : 242));
  hlLines.forEach((line, idx) => {
    ctx.fillStyle = idx === hlLines.length - 1 ? theme.primary : theme.headlineDark;
    ctx.fillText(line, leftX, curY);
    curY += hlLineH;
  });

  // 5. Accent Divider
  ctx.fillStyle = theme.secondary;
  drawRoundRect(ctx, leftX, curY + (isLandscape ? 2 : (isPortrait ? 12 : 6)), isLandscape ? 76 : (isStory ? 116 : 92), 6, 3);
  ctx.fill();
  curY += (isLandscape ? 28 : (isStory ? 48 : (isPortrait ? 54 : 40)));

  // 6. Short Supporting Message
  const desc = content.desc;
  if (desc) {
    let descFont = isLandscape ? (isXLandscape ? 18 : 17) : (isStory ? 27 : (isPortrait ? 22 : 20));
    const minDescFont = isLandscape ? 13 : 16;
    let descLines = [];
    while (descFont >= minDescFont) {
      ctx.font = `500 ${descFont}px Inter, system-ui, sans-serif`;
      descLines = wrapLines(ctx, desc, maxTextW, 6);
      if (descLines.length <= (isLandscape ? 3 : 5)) break;
      descFont -= 1;
    }
    const descLineH = Math.round(descFont * (isLandscape ? 1.38 : (isPortrait ? 1.46 : 1.42)));
    ctx.fillStyle = '#334155';
    descLines.slice(0, isLandscape ? 3 : 5).forEach((l) => {
      ctx.fillText(l, leftX, curY);
      curY += descLineH;
    });
    curY += (isLandscape ? (isXLandscape ? 14 : 10) : (isStory ? 24 : (isPortrait ? 24 : 16)));
  }

  // In Story (1080x1920), place the Circular Visual cleanly in the center band, then highlights + CTA below
  const storyCircleCy = isStory ? Math.max(curY + storyOuterR + 52, estStoryCircleCy) : 0;
  if (isStory) {
    curY = storyCircleCy + storyOuterR + 64;
  }

  // 6b. 2-3 Short Festive Wishes / Celebration Highlights
  const maxHighlightY = isLandscape ? (footerY - 76) : (isStory ? (footerY - 300) : (isPortrait ? (footerY - 235) : 775));
  if (content.highlights.length > 0) {
    ctx.font = `600 ${isLandscape ? (isXLandscape ? 18 : 17) : (isStory ? 25 : (isPortrait ? 19 : 18))}px Inter, system-ui, sans-serif`;
    content.highlights.forEach((item) => {
      if (curY > maxHighlightY) return;
      ctx.save();
      ctx.fillStyle = theme.secondary;
      drawStar(ctx, leftX + 9, curY - 6, 4, isLandscape ? 7.5 : (isStory ? 10 : 8), 3.2);
      ctx.restore();

      ctx.fillStyle = theme.headlineDark;
      const itemLines = wrapLines(ctx, item, maxTextW - 34, 2);
      itemLines.forEach((il) => {
        ctx.fillText(il, leftX + 32, curY);
        curY += (isLandscape ? (isXLandscape ? 26 : 24) : (isStory ? 36 : (isPortrait ? 30 : 25)));
      });
      curY += (isLandscape ? (isXLandscape ? 12 : 9) : (isStory ? 22 : (isPortrait ? 16 : 12)));
    });
    curY += (isLandscape ? 6 : (isPortrait ? 14 : 10));
  }

  // 7. Occasion-Appropriate CTA Pill
  const cta = content.cta;
  let ctaBottomY = curY;
  if (cta) {
    const ctaH = isLandscape ? 44 : (isStory ? 66 : (isPortrait ? 58 : 52));
    ctx.font = `700 ${isLandscape ? 16 : (isStory ? 22 : (isPortrait ? 19 : 18))}px Inter, system-ui, sans-serif`;
    const ctaW = Math.min(isStory ? 440 : 360, Math.max(isLandscape ? 185 : 210, Math.ceil(ctx.measureText(cta).width + 64)));
    const ctaX = isStory ? Math.round((W - ctaW) / 2) : leftX;
    const ctaY = isLandscape
      ? Math.min(footerY - ctaH - 18, Math.max(curY + (isXLandscape ? 20 : 16), isXLandscape ? 430 : 415))
      : (isStory
        ? Math.min(footerY - ctaH - 210, curY + 44)
        : (isPortrait
          ? Math.min(footerY - ctaH - 180, Math.max(curY + 32, 795))
          : Math.min(765, Math.max(curY + 22, 675))));
    ctaBottomY = ctaY + ctaH;
    ctx.fillStyle = theme.primary;
    drawRoundRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(cta, ctaX + ctaW / 2, ctaY + Math.round(ctaH * 0.62));
    ctx.textAlign = 'left';
  }

  // 8. Circular Visual
  const cx = isLandscape ? landscapeCircleCx : (isStory ? storyCircleCx : (isPortrait ? portraitCircleCx : 820));
  const cy = isLandscape ? landscapeCircleCy : (isStory ? storyCircleCy : (isPortrait ? portraitCircleCy : 475));
  const outerR = isLandscape ? landscapeOuterR : (isStory ? storyOuterR : (isPortrait ? portraitOuterR : 222));
  ctx.fillStyle = theme.secondary;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR + (isLandscape ? 10 : 14), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, outerR + 4, 0, Math.PI * 2);
  ctx.fill();

  if (photoImg && photoImg.width > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 4, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max((outerR * 2) / photoImg.width, (outerR * 2) / photoImg.height) * (post?.imageScale || 1);
    const dw = photoImg.width * scale;
    const dh = photoImg.height * scale;
    const dx = cx - dw / 2 + (post?.imageX || 0);
    const dy = cy - dh / 2 + (post?.imageY || 0);
    ctx.drawImage(photoImg, dx, dy, dw, dh);
    ctx.restore();
  } else {
    drawCulturalVectorEmblem(ctx, cx, cy, outerR - 4, theme);
  }

  // 9. Lower-Half Category-Aware Secondary Celebration Card
  if (content.secondaryMessage && !isLandscape) {
    const cardX = leftX;
    const cardH = isStory ? 132 : (isPortrait ? 126 : 110);
    const cardY = isStory
      ? Math.min(footerY - cardH - 48, Math.max(ctaBottomY + 64, footerY - 220))
      : (isPortrait
        ? Math.min(footerY - cardH - 28, Math.max(ctaBottomY + 40, cy + outerR + 48))
        : Math.min(footerY - cardH - 28, Math.max(ctaBottomY + 34, 790)));
    const cardW = W - leftX * 2;

    ctx.save();
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundRect(ctx, cardX + 18, cardY + 20, 6, cardH - 40, 3);
    ctx.fillStyle = theme.primary;
    ctx.fill();

    ctx.font = `800 ${isStory || isPortrait ? 14 : 13}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = theme.secondary;
    ctx.textAlign = 'left';
    ctx.fillText('WARM WISHES & GOODWILL', cardX + 42, cardY + (isStory ? 40 : 35));

    let secFont = isStory ? 22 : (isPortrait ? 20 : 18.5);
    let secLines = [];
    while (secFont >= 15) {
      ctx.font = `500 ${secFont}px Inter, system-ui, sans-serif`;
      secLines = wrapLines(ctx, content.secondaryMessage, cardW - 140, 3);
      if (secLines.length <= 2) break;
      secFont -= 1;
    }
    ctx.fillStyle = theme.headlineDark;
    const secLineH = isStory ? 29 : 26;
    const secStartY = isStory ? (secLines.length === 1 ? 82 : 72) : 66;
    secLines.slice(0, 2).forEach((sl, idx) => {
      ctx.fillText(sl, cardX + 42, cardY + secStartY + idx * secLineH);
    });

    ctx.fillStyle = theme.primary;
    ctx.globalAlpha = 0.22;
    drawStar(ctx, cardX + cardW - 52, cardY + cardH / 2, 4, 24, 9);
    ctx.restore();
  } else if (content.secondaryMessage && isLandscape) {
    // Compact secondary wish card below circle on Landscape
    const cardX = Math.round(W * 0.54);
    const cardW = W - cardX - 48;
    const cardH = isXLandscape ? 84 : 78;
    const cardY = Math.max(cy + outerR + 14, footerY - cardH - 18);
    if (cardY + cardH <= footerY - 12) {
      ctx.save();
      drawRoundRect(ctx, cardX, cardY, cardW, cardH, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = theme.accentSoft;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawRoundRect(ctx, cardX + 12, cardY + 14, 4, cardH - 28, 2);
      ctx.fillStyle = theme.primary;
      ctx.fill();

      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = theme.secondary;
      ctx.textAlign = 'left';
      ctx.fillText('WARM WISHES', cardX + 26, cardY + 26);

      ctx.font = '500 15px Inter, system-ui, sans-serif';
      ctx.fillStyle = theme.headlineDark;
      const secLines = wrapLines(ctx, content.secondaryMessage, cardW - 42, 2);
      const secY = secLines.length === 1 ? cardY + 53 : cardY + 46;
      secLines.slice(0, 2).forEach((sl, idx) => {
        ctx.fillText(sl, cardX + 26, secY + idx * 19);
      });
      ctx.restore();
    }
  }

  // 10. Consistent Footer Bar with Brand Website & Contact Phone
  ctx.fillStyle = theme.footerBg;
  ctx.fillRect(0, footerY, W, footerH);

  const phone = (post?.phone !== undefined ? String(post.phone) : (brand?.phone ?? '+91-9884777171')).trim();
  const website = (post?.website !== undefined ? String(post.website) : (brand?.websiteUrl ?? 'www.infinitetechai.com')).trim();

  ctx.font = `700 ${isLandscape ? 16 : 20}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  const footerTextY = footerY + Math.round(footerH * 0.6);
  if (phone) {
    ctx.textAlign = 'left';
    ctx.fillText(`Reach Us : ${phone}`, leftX, footerTextY);
  }
  if (website) {
    ctx.textAlign = 'right';
    ctx.fillText(website, W - (isLandscape ? 52 : 64), footerTextY);
  }
  ctx.textAlign = 'left';
}
