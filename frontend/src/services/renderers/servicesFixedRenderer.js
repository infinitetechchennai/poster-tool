/**
 * Services Fixed-Layout Poster Renderer (1080 × 1080 px)
 * Master Reference Layout for InfiniteTech AI Services
 */

import { drawRoundRect } from '../../utils/textLayout';

/**
 * Neutral, brand-aligned business consulting SVG data URL used when no domain-specific
 * illustration asset exists (avoids showing an unrelated AI robot on healthcare, energy, etc.).
 */
function buildNeutralBusinessIllustrationSvg(accent = '#018A83', softBg = '#E6F4F3') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <circle cx="290" cy="275" r="215" fill="${softBg}"/>
    <rect x="115" y="135" width="330" height="240" rx="18" fill="#FFFFFF" stroke="#0B0F19" stroke-width="5"/>
    <rect x="115" y="135" width="330" height="44" rx="18" fill="${accent}"/>
    <rect x="115" y="162" width="330" height="17" fill="${accent}"/>
    <circle cx="148" cy="157" r="6" fill="#FFFFFF"/>
    <circle cx="170" cy="157" r="6" fill="#FFFFFF" opacity="0.75"/>
    <circle cx="192" cy="157" r="6" fill="#FFFFFF" opacity="0.5"/>
    <rect x="148" y="210" width="120" height="16" rx="8" fill="#0B0F19"/>
    <rect x="148" y="240" width="180" height="10" rx="5" fill="#94A3B8"/>
    <rect x="148" y="262" width="150" height="10" rx="5" fill="#CBD5E1"/>
    <rect x="148" y="300" width="55" height="46" rx="8" fill="${softBg}" stroke="${accent}" stroke-width="3"/>
    <rect x="218" y="282" width="55" height="64" rx="8" fill="${accent}" opacity="0.85"/>
    <rect x="288" y="264" width="55" height="82" rx="8" fill="#0B0F19"/>
    <circle cx="388" cy="245" r="34" fill="${softBg}" stroke="${accent}" stroke-width="4"/>
    <path d="M374 246 l10 10 l18 -20" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="90" y1="415" x2="470" y2="415" stroke="#0B0F19" stroke-width="5" stroke-linecap="round"/>
    <line x1="130" y1="445" x2="430" y2="445" stroke="#0B0F19" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildMobileAppIllustrationSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <circle cx="290" cy="275" r="215" fill="#E6F4F3"/>
    <rect x="175" y="75" width="210" height="400" rx="30" fill="#0B0F19" stroke="#0B0F19" stroke-width="6"/>
    <rect x="189" y="95" width="182" height="360" rx="20" fill="#FFFFFF"/>
    <rect x="245" y="106" width="70" height="10" rx="5" fill="#CBD5E1"/>
    <rect x="207" y="134" width="146" height="54" rx="12" fill="#018A83"/>
    <rect x="221" y="148" width="84" height="10" rx="5" fill="#FFFFFF"/>
    <rect x="221" y="165" width="54" height="8" rx="4" fill="#CCFBF1"/>
    <rect x="207" y="204" width="68" height="68" rx="12" fill="#F1F5F9" stroke="#018A83" stroke-width="3"/>
    <rect x="285" y="204" width="68" height="68" rx="12" fill="#F1F5F9" stroke="#0B0F19" stroke-width="3"/>
    <circle cx="241" cy="238" r="14" fill="#018A83"/>
    <rect x="303" y="226" width="32" height="24" rx="5" fill="#0B0F19"/>
    <rect x="207" y="290" width="146" height="44" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="221" y="305" width="90" height="8" rx="4" fill="#0B0F19"/>
    <rect x="221" y="319" width="60" height="6" rx="3" fill="#94A3B8"/>
    <rect x="207" y="348" width="146" height="44" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="221" y="363" width="102" height="8" rx="4" fill="#0B0F19"/>
    <rect x="221" y="377" width="72" height="6" rx="3" fill="#94A3B8"/>
    <rect x="230" y="410" width="100" height="28" rx="14" fill="#018A83"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildWebDevIllustrationSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">
    <circle cx="285" cy="275" r="215" fill="#E0F2FE"/>
    <rect x="80" y="125" width="360" height="250" rx="16" fill="#FFFFFF" stroke="#0B0F19" stroke-width="5"/>
    <rect x="80" y="125" width="360" height="40" rx="16" fill="#018A83"/>
    <rect x="80" y="148" width="360" height="17" fill="#018A83"/>
    <circle cx="108" cy="145" r="6" fill="#FFFFFF"/>
    <circle cx="128" cy="145" r="6" fill="#FFFFFF" opacity="0.75"/>
    <circle cx="148" cy="145" r="6" fill="#FFFFFF" opacity="0.5"/>
    <rect x="112" y="192" width="140" height="20" rx="6" fill="#0B0F19"/>
    <rect x="112" y="224" width="185" height="10" rx="5" fill="#94A3B8"/>
    <rect x="112" y="244" width="155" height="10" rx="5" fill="#CBD5E1"/>
    <rect x="112" y="274" width="96" height="32" rx="8" fill="#018A83"/>
    <rect x="224" y="274" width="96" height="68" rx="10" fill="#F1F5F9" stroke="#018A83" stroke-width="3"/>
    <rect x="355" y="185" width="125" height="225" rx="20" fill="#0B0F19"/>
    <rect x="365" y="199" width="105" height="197" rx="12" fill="#FFFFFF"/>
    <rect x="379" y="218" width="77" height="36" rx="8" fill="#018A83"/>
    <rect x="379" y="268" width="77" height="44" rx="8" fill="#E0F2FE"/>
    <rect x="379" y="324" width="77" height="44" rx="8" fill="#F1F5F9"/>
    <line x1="70" y1="425" x2="490" y2="425" stroke="#0B0F19" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Resolves topic illustration URL for Services poster based on semantic subject & business domain
 */
export function resolveServiceIllustrationUrl(post, topic = '') {
  if (post?.uploadedImage) return post.uploadedImage;
  if (post?.imageUrl && !post.imageUrl.includes('pexels-') && !post.imageUrl.includes('unsplash.com')) {
    return post.imageUrl;
  }
  const text = ((post?.headline || '') + ' ' + (topic || '') + ' ' + (post?.topic || '')).toLowerCase();
  if (/\b(cyber|security|soc|penetration|threat|infosec)\b/.test(text)) {
    return '/assets/illustrations/services_cybersecurity.png';
  }
  if (/\b(data|analytic|bi|dashboard|business intelligence|reporting)\b/.test(text)) {
    return '/assets/illustrations/services_data_analytics.png';
  }
  if (/\b(cloud|devops|aws|azure|gcp|oracle cloud|kubernetes|k8s|server|infrastructure|iaas|paas|saas|hosting)\b/.test(text)) {
    return '/assets/illustrations/services_cloud_services.png';
  }
  if (/\b(mobile|ios|android|flutter|react native)\b/.test(text) || (/\bapp\b/.test(text) && !/\bweb\b/.test(text))) {
    return buildMobileAppIllustrationSvg();
  }
  if (/\b(web|website|frontend|full stack|ecommerce|portal)\b/.test(text)) {
    return buildWebDevIllustrationSvg();
  }
  if (/\b(software|python|java|node|django|backend|api|coding|programming|application development|mlm|erp|crm)\b/.test(text)) {
    return '/assets/illustrations/services_software_development.png';
  }
  if (/\b(marketing|seo|growth|campaign|social media|branding|ads)\b/.test(text)) {
    return '/assets/illustrations/services_digital_marketing.png';
  }
  if (/\b(ai|artificial intelligence|machine learning|ml|llm|chatbot|generative|automation|rpa|neural|nlp)\b/.test(text)) {
    return '/assets/illustrations/services_ai_development.png';
  }
  if (/\b(renewable|solar|wind|clean energy|sustainability|green energy|esg)\b/.test(text)) {
    return buildNeutralBusinessIllustrationSvg('#0D9488', '#CCFBF1');
  }
  if (/\b(health|healthcare|medical|clinic|hospital|patient|pharma)\b/.test(text)) {
    return buildNeutralBusinessIllustrationSvg('#0284C7', '#E0F2FE');
  }
  // Neutral business consulting illustration for any other domain (never an unrelated AI robot)
  return buildNeutralBusinessIllustrationSvg('#018A83', '#E6F4F3');
}

/**
 * Smart title formatter: dynamically calculates font size (38px..64px) and wraps up to 3 lines
 * so that no words are ever truncated or clipped, and the title stays cleanly inside the header region.
 */
function formatTitleLines(ctx, text, maxWidth = 580, maxHeight = 165) {
  const clean = text.toUpperCase().replace(/\s+/g, ' ').trim();
  let fontSize = clean.length > 35 ? 44 : (clean.length > 24 ? 52 : (clean.length > 16 ? 58 : 64));
  const minFontSize = 38;

  while (fontSize >= minFontSize) {
    ctx.font = `900 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
    const words = clean.split(' ');
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const test = currentLine + ' ' + words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        currentLine = test;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    if (currentLine) lines.push(currentLine);

    const totalHeight = lines.length * (fontSize * 1.08);
    if (lines.length <= 3 && totalHeight <= maxHeight) {
      return { lines, fontSize };
    }
    fontSize -= 3;
  }

  // Fallback at minFontSize: wrap up to 3 lines
  ctx.font = `900 ${minFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  const words = clean.split(' ');
  const lines = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = currentLine + ' ' + words[i];
    if (ctx.measureText(test).width <= maxWidth) {
      currentLine = test;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  if (currentLine) lines.push(currentLine);
  return { lines: lines.slice(0, 3), fontSize: minFontSize };
}

/**
 * Section heading formatter: wraps within maxWidth (390px) into 1-2 lines
 * so that it NEVER touches or overlaps the illustration beginning at x = 440.
 */
function formatSectionHeadingLines(ctx, text, maxWidth = 390) {
  const clean = text.toUpperCase().replace(/\s+/g, ' ').trim();
  let fontSize = 32; // Starting target: 32px
  const minFontSize = 18;

  while (fontSize >= minFontSize) {
    ctx.font = `800 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
    const words = clean.split(' ');
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const test = currentLine + ' ' + words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        currentLine = test;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    if (currentLine) lines.push(currentLine);

    if (lines.length <= 2) {
      return { lines, fontSize };
    }
    fontSize -= 2;
  }

  // Fallback at minFontSize: preserve all words without dropping trailing words
  ctx.font = `800 ${minFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  const words = clean.split(' ');
  const lines = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = currentLine + ' ' + words[i];
    if (ctx.measureText(test).width <= maxWidth) {
      currentLine = test;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  if (currentLine) lines.push(currentLine);
  return { lines, fontSize: minFontSize };
}

/**
 * Slogan / Quote formatter: wraps within maxWidth (960px) and maxHeight (70px)
 * so that it is centered, fits comfortably, and NEVER clips or overflows canvas boundaries.
 */
function formatSloganLines(ctx, text, maxWidth = 960, maxHeight = 70) {
  const clean = text.trim().replace(/^["']|["']$/g, '');
  let fontSize = 22; // Starting target: 22px
  const minFontSize = 17;

  while (fontSize >= minFontSize) {
    ctx.font = `800 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
    const words = clean.split(' ');
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const test = currentLine + ' ' + words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        currentLine = test;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    if (currentLine) lines.push(currentLine);

    const totalHeight = lines.length * (fontSize * 1.35);
    if (lines.length <= 2 && totalHeight <= maxHeight) {
      return { lines, fontSize };
    }
    if (lines.length <= 3 && totalHeight <= maxHeight && fontSize <= 18) {
      return { lines, fontSize };
    }
    fontSize -= 1;
  }

  // Fallback at minFontSize
  ctx.font = `800 ${minFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  const words = clean.split(' ');
  const lines = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = currentLine + ' ' + words[i];
    if (ctx.measureText(test).width <= maxWidth) {
      currentLine = test;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  if (currentLine) lines.push(currentLine);
  return { lines: lines.slice(0, 2), fontSize: minFontSize };
}

/**
 * Draws checkmark circle icon on canvas
 */
function drawCheckmarkCircle(ctx, cx, cy, radius = 13, bgColor = '#018A83') {
  ctx.save();
  // Teal Circle
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // White Tick Mark
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy);
  ctx.lineTo(cx - 1, cy + 4);
  ctx.lineTo(cx + 6, cy - 4);
  ctx.stroke();
  ctx.restore();
}

/**
 * Master Canvas Renderer for Services Fixed Layout 1080x1080
 */
export async function renderServicesPoster1080({
  ctx,
  width = 1080,
  height = 1080,
  post,
  brand,
  logoImg,
  illustImg
}) {
  ctx.save();

  const isLandscape = width > height * 1.15;
  const isStory = height >= width * 1.6;
  const isPortrait = height > width * 1.1 && !isStory;
  const marginX = isLandscape ? 48 : 45;
  const rightX = width - marginX;

  // 1. Solid Pure White Background (No artifacts, no border)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // 2. Extract and sanitize fields
  const title = (post?.headline || post?.title || brand?.companyName || 'OUR SERVICES').toUpperCase().trim();
  const supportingHeading = (
    post?.supportingHeading ||
    post?.headlinePrefix ||
    post?.tagline ||
    'WHAT WE OFFER'
  ).toUpperCase().trim();

  const rawPoints = Array.isArray(post?.keyPoints)
    ? post.keyPoints
    : (Array.isArray(post?.deliverables)
      ? post.deliverables
      : (Array.isArray(post?.points) ? post.points : (Array.isArray(post?.servicePoints) ? post.servicePoints : [])));
  const displayPoints = rawPoints.slice(0, 4).map(p => {
    return typeof p === 'object' && p !== null ? (p.title || p.desc || String(p)) : String(p);
  });

  const ctaText = (post?.cta || 'CONTACT US').toUpperCase().trim();
  const rawQuote = post?.quote || post?.keyMessage || '';
  const quoteText = rawQuote.trim() ? `"${rawQuote.trim().replace(/^["']|["']$/g, '').toUpperCase()}"` : '';
  const phone = post?.phone !== undefined ? String(post.phone).trim() : (brand?.phone ?? '');
  const website = post?.website !== undefined ? String(post.website).trim() : (brand?.websiteUrl ?? '');

  // 3. Render Top Logo (Upper-Right: Strict aspect ratio, right aligned)
  const maxLogoW = isLandscape ? 240 : 315;
  const maxLogoH = isLandscape ? 54 : 80;
  const logoTopY = isLandscape ? 24 : 55;
  if (logoImg && logoImg.width > 0) {
    const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height);
    const lw = logoImg.width * scale;
    const lh = logoImg.height * scale;
    const logoX = rightX - lw;
    const logoY = logoTopY + (maxLogoH - lh) / 2;
    ctx.drawImage(logoImg, logoX, logoY, lw, lh);
  } else {
    ctx.font = `800 ${isLandscape ? 22 : 28}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#018A83';
    ctx.textAlign = 'right';
    ctx.fillText('INFINITE TECH AI', rightX, logoTopY + 36);
    ctx.textAlign = 'left';
  }

  const footerH = isLandscape ? 64 : (isStory ? 104 : 90);
  const footerY = height - footerH;

  // 4. Render Main Title (Upper-Left)
  const titleMaxW = isLandscape ? Math.round(width * 0.52) : (isStory ? 620 : 580);
  const titleMaxH = isLandscape ? 112 : (isStory ? 190 : 165);
  const { lines: titleLines, fontSize: rawTitleFont } = formatTitleLines(ctx, title, titleMaxW, titleMaxH);
  const titleFontSize = isLandscape ? Math.min(rawTitleFont, 44) : rawTitleFont;
  ctx.font = `900 ${titleFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#0B0F19';
  ctx.textAlign = 'left';
  const lineSpacing = titleFontSize * 1.08;
  const titleY = isLandscape
    ? (titleLines.length === 1 ? 74 : (titleLines.length === 2 ? 62 : 52))
    : (isStory
      ? (titleLines.length === 1 ? 160 : (titleLines.length === 2 ? 125 : 105))
      : (titleLines.length === 1 ? 140 : (titleLines.length === 2 ? 100 : 80)));
  for (let i = 0; i < titleLines.length; i++) {
    ctx.fillText(titleLines[i], marginX, titleY + (i * lineSpacing));
  }
  const titleEndY = titleY + Math.max(0, titleLines.length - 1) * lineSpacing;

  // 5. Render Supporting Heading
  const headingMaxW = isLandscape ? 580 : (isStory ? 920 : (isPortrait ? 430 : 390));
  const { lines: headingLines, fontSize: rawHeadingFont } = formatSectionHeadingLines(ctx, supportingHeading, headingMaxW);
  const headingFontSize = isLandscape ? Math.min(rawHeadingFont, 22) : (isStory ? Math.max(rawHeadingFont, 28) : (isPortrait ? Math.max(rawHeadingFont, 25) : rawHeadingFont));
  ctx.font = `800 ${headingFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#018A83';
  ctx.textAlign = 'left';
  const headingLineHeight = headingFontSize * 1.2;
  const startHeadingY = isLandscape
    ? Math.max(168, titleEndY + 38)
    : (isStory
      ? Math.max(360, titleEndY + 76)
      : (isPortrait ? Math.max(300, titleEndY + 60) : (headingLines.length === 1 ? 280 : 262)));
  headingLines.forEach((line, idx) => {
    ctx.fillText(line, marginX, startHeadingY + (idx * headingLineHeight));
  });
  const headingEndY = startHeadingY + Math.max(0, headingLines.length - 1) * headingLineHeight;

  // 6. Render Service Points
  const numPoints = displayPoints.length;
  const startY = isLandscape
    ? headingEndY + 38
    : (isStory
      ? headingEndY + 76
      : (isPortrait ? headingEndY + 64 : (headingLines.length > 1 ? 345 : 340)));
  const pointGap = isLandscape
    ? (numPoints >= 4 ? 44 : 50)
    : (isStory
      ? 102
      : (isPortrait ? (numPoints >= 4 ? 88 : 96) : (numPoints >= 5 ? 56 : 62)));
  const maxTextW = isLandscape ? 520 : (isStory ? 900 : 338);

  displayPoints.forEach((pointText, idx) => {
    const currentY = startY + (idx * pointGap);
    drawCheckmarkCircle(ctx, marginX + 13, currentY - 7, isLandscape ? 11 : 13, '#018A83');

    let pointFontSize = isLandscape ? 21 : (isStory ? 27 : (isPortrait ? 24 : 22));
    ctx.font = `700 ${pointFontSize}px Inter, system-ui, -apple-system, sans-serif`;
    while (ctx.measureText(pointText).width > maxTextW && pointFontSize > (isLandscape ? 15 : (isStory ? 21 : 16))) {
      pointFontSize -= 1;
      ctx.font = `700 ${pointFontSize}px Inter, system-ui, -apple-system, sans-serif`;
    }

    ctx.fillStyle = '#0B0F19';
    ctx.textAlign = 'left';

    if (ctx.measureText(pointText).width <= maxTextW) {
      ctx.fillText(pointText, marginX + 39, currentY);
    } else {
      const words = pointText.split(/\s+/);
      let line1 = words[0] || '';
      let splitIdx = words.length;
      for (let w = 1; w < words.length; w++) {
        const cand = `${line1} ${words[w]}`;
        if (ctx.measureText(cand).width <= maxTextW) {
          line1 = cand;
        } else {
          splitIdx = w;
          break;
        }
      }
      const line2 = words.slice(splitIdx).join(' ');
      if (line2) {
        let l2 = line2;
        while (ctx.measureText(l2).width > maxTextW && l2.length > 8) {
          l2 = l2.replace(/\s+\S+$/, '') + '…';
        }
        ctx.fillText(line1, marginX + 39, currentY - 7);
        ctx.fillText(l2, marginX + 39, currentY + pointFontSize - 3);
      } else {
        ctx.fillText(line1, marginX + 39, currentY);
      }
    }
  });
  const lastPointY = numPoints > 0 ? startY + (numPoints - 1) * pointGap : headingEndY + 24;

  // 7. Render Illustration (Story centers illustration vertically in middle-lower band; others right column)
  const illustAreaX = isLandscape ? 655 : (isStory ? 175 : 440);
  const illustAreaY = isLandscape ? 80 : (isStory ? Math.max(lastPointY + 42, 760) : (isPortrait ? 235 : 175));
  const illustAreaW = isLandscape ? (rightX - illustAreaX) : (isStory ? 730 : 595);
  const groundY = isLandscape
    ? (footerY - 94)
    : (isStory
      ? Math.min(footerY - 390, illustAreaY + 560)
      : (isPortrait ? Math.round(height * 0.69) : 706));
  const illustAreaH = Math.max(240, groundY - illustAreaY);

  if (illustImg && illustImg.width > 0) {
    const scale = Math.min(illustAreaW / illustImg.width, illustAreaH / illustImg.height);
    const iw = illustImg.width * scale;
    const ih = illustImg.height * scale;
    const ix = illustAreaX + (illustAreaW - iw) / 2;
    const iy = illustAreaY + (illustAreaH - ih);
    ctx.drawImage(illustImg, ix, iy, iw, ih);
  }

  // Ground line under illustration
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(isLandscape ? illustAreaX - 10 : (isStory ? 140 : 430), groundY);
  ctx.lineTo(isStory ? width - 140 : rightX - 5, groundY);
  ctx.stroke();

  // 8. Render CTA Button
  const ctaH = isLandscape ? 52 : (isStory ? 76 : 66);
  const maxCtaW = isLandscape ? 380 : (isStory ? 540 : 390);
  let ctaFontSize = isLandscape ? 20 : (isStory ? 27 : 25);
  ctx.font = `800 ${ctaFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  let textW = ctx.measureText(ctaText).width;
  while (textW + 48 > maxCtaW && ctaFontSize > 15) {
    ctaFontSize -= 1;
    ctx.font = `800 ${ctaFontSize}px Inter, system-ui, -apple-system, sans-serif`;
    textW = ctx.measureText(ctaText).width;
  }
  const ctaW = Math.min(maxCtaW, Math.max(isLandscape ? 250 : 330, Math.ceil(textW + 52)));
  const ctaX = isStory ? Math.round((width - ctaW) / 2) : marginX;
  const ctaY = isLandscape
    ? Math.min(footerY - ctaH - 22, Math.max(lastPointY + 30, 420))
    : (isStory
      ? groundY + 62
      : (isPortrait ? Math.min(footerY - 260, Math.max(lastPointY + 48, 695)) : Math.min(648, Math.max(lastPointY + 42, 628))));
  ctx.fillStyle = '#018A83';
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(ctaX, ctaY, ctaW, ctaH, 8);
    ctx.fill();
  } else {
    drawRoundRect(ctx, ctaX, ctaY, ctaW, ctaH, 8);
    ctx.fill();
  }
  ctx.font = `800 ${ctaFontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(ctaText, ctaX + (ctaW / 2), ctaY + Math.round((ctaH + ctaFontSize * 0.72) / 2));
  ctx.textAlign = 'left';

  // 9. Render Motivational Quote Above Footer (only when present)
  if (quoteText) {
    if (isLandscape) {
      const qMaxW = rightX - illustAreaX + 36;
      const { lines: sloganLines, fontSize: rawSloganFont } = formatSloganLines(ctx, quoteText, qMaxW, 66);
      const sloganFontSize = Math.min(rawSloganFont, height >= 660 ? 21 : 20);
      ctx.font = `800 ${sloganFontSize}px Inter, system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#0B0F19';
      ctx.textAlign = 'center';
      const sloganLineHeight = sloganFontSize * 1.28;
      const qCenterX = illustAreaX + (rightX - illustAreaX) / 2;
      const startSloganY = groundY + (sloganLines.length === 1 ? 52 : 38);
      sloganLines.slice(0, 2).forEach((line, idx) => {
        ctx.fillText(line, qCenterX, startSloganY + (idx * sloganLineHeight));
      });
      ctx.textAlign = 'left';
    } else {
      const { lines: sloganLines, fontSize: rawSloganFont } = formatSloganLines(ctx, quoteText, width - 120, 74);
      const sloganFontSize = isStory ? Math.max(rawSloganFont, 25) : (isPortrait ? Math.max(rawSloganFont, 24) : rawSloganFont);
      ctx.font = `800 ${sloganFontSize}px Inter, system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#0B0F19';
      ctx.textAlign = 'center';
      const sloganLineHeight = sloganFontSize * 1.35;
      const midBandY = isStory
        ? Math.round((ctaY + ctaH + footerY) / 2)
        : Math.round((groundY + footerY) / 2);
      const startSloganY = midBandY - ((sloganLines.length - 1) * sloganLineHeight) / 2 + 6;
      sloganLines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, startSloganY + (idx * sloganLineHeight));
      });
      ctx.textAlign = 'left';
    }
  }

  // 10. Render Fixed Bottom Footer Bar
  ctx.fillStyle = '#018A83';
  ctx.fillRect(0, footerY, width, footerH);

  ctx.font = `600 ${isLandscape ? 18 : (isStory ? 21 : 19)}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  const footerTextY = footerY + Math.round(footerH * 0.58);
  if (phone) {
    ctx.textAlign = 'left';
    ctx.fillText(`Reach Us : ${phone}`, marginX, footerTextY);
  }

  if (website) {
    ctx.textAlign = 'right';
    ctx.fillText(`web : ${website}`, rightX, footerTextY);
  }
  ctx.textAlign = 'left';

  ctx.restore();
}
