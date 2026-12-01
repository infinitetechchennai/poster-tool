/**
 * Shared Canvas Utilities for Professional White & Teal (#008080) Posters
 * 
 * Inspired by high-converting agency marketing graphics:
 * - Fluid bezier wave ribbons with clipping masks
 * - Dynamic diagonal velocity bands
 * - 3D device showcases & pedestals
 * - Big, bold, colorful display typography (70px - 105px)
 * - Dot matrix grids & perspective warp meshes
 * - Circular icon specification rows & floating glossy badges
 * - Clickable-looking Call To Action buttons + contact capsules
 */

import {
  drawRoundRect,
  wrapText,
  fitHeadline,
  drawCtaArrowBadge,
  drawCheckmarkIcon,
  drawGlobeIcon,
  drawBriefcaseIcon,
  drawTargetIcon,
  drawZapIcon,
  drawSparkleIcon,
  drawClockIcon
} from '../../utils/textLayout.js';

export const TEAL_PRIMARY = '#008080';
export const TEAL_DARK = '#004D4D';
export const TEAL_LIGHT = '#00A2A2';
export const TEAL_VIBRANT = '#14B8A6';
export const TEAL_BG_TINT = '#F0FDFA';
export const TEAL_BG_LIGHT = '#E6F4F4';
export const TEAL_BORDER = 'rgba(0, 128, 128, 0.22)';
export const TEXT_DARK = '#0F172A';
export const TEXT_MUTED = '#475569';
export const GOLD_ACCENT = '#D97706';

/**
 * 1. Poster Background with Optional Dot Matrix or Warp Mesh
 */
export async function renderPosterBackground({
  ctx,
  width,
  height,
  post,
  style,
  accentColor = TEAL_PRIMARY,
  pattern = 'dots',
  topicImg = null
}) {
  ctx.save();

  // Resolve photo from user upload OR matched local images_AI folder
  const bgImg = (post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width)
    ? post.uploadedImage
    : (topicImg && topicImg.width && post?.showBackgroundImage !== false)
      ? topicImg
      : null;

  if (bgImg && bgImg.width > 0) {
    ctx.__hasBackgroundImage = true;
    ctx.__cardOpacity = typeof post?.cardOpacity === 'number' ? post.cardOpacity : 0.0;
    ctx.__cardStyle = post?.cardStyle || (post?.cardOpacity > 0.05 ? 'glass' : 'minimal');
    ctx.__bgOverlayOpacity = post?.bgOverlayOpacity ?? 0.38;

    const scale = Math.max(width / bgImg.width, height / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    ctx.drawImage(bgImg, dx, dy, dw, dh);

    // Cinematic Dual-Zone Atmospheric Scrim
    // Darkens top & bottom background zones so typography and floating UI elements pop with 100% legibility
    const effectiveAlpha = Math.max(0.55, post?.bgOverlayOpacity ?? 0.60);
    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, `rgba(15, 23, 42, ${Math.min(0.88, effectiveAlpha * 1.20)})`);
    scrim.addColorStop(0.35, `rgba(15, 23, 42, ${Math.min(0.82, effectiveAlpha * 1.05)})`);
    scrim.addColorStop(0.60, `rgba(15, 23, 42, ${Math.min(0.70, effectiveAlpha * 0.85)})`);
    scrim.addColorStop(0.85, `rgba(15, 23, 42, ${Math.min(0.95, effectiveAlpha * 1.30)})`);
    scrim.addColorStop(1, `rgba(15, 23, 42, 0.98)`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    // Subtle ambient color-grade tone: soft teal wash bridging cold neon UI with warm photo
    const toneGrad = ctx.createRadialGradient(width / 2, height * 0.45, 100, width / 2, height * 0.45, width * 0.75);
    toneGrad.addColorStop(0, 'rgba(0, 128, 128, 0.12)');
    toneGrad.addColorStop(1, 'rgba(15, 23, 42, 0.35)');
    ctx.fillStyle = toneGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
    return;
  }

  // Base Clean White Canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Soft Ambient Light Teal Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.70, '#FFFFFF');
  bgGrad.addColorStop(1, TEAL_BG_TINT);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Architectural Background Elements based on pattern
  if (pattern === 'dots' || pattern === 'default') {
    // Dot Matrix Pattern in Top-Right and Bottom-Left
    drawDotMatrix(ctx, width * 0.60, 36, 220, 120, 28, 2.8, 'rgba(0, 128, 128, 0.16)');
    drawDotMatrix(ctx, 40, height - 180, 160, 90, 26, 2.5, 'rgba(0, 128, 128, 0.12)');
  } else if (pattern === 'warp-mesh') {
    // Dynamic Perspective Warp Mesh Grid
    drawWarpMesh(ctx, width, height, 'rgba(0, 128, 128, 0.08)');
  } else {
    // Subtle architectural grid
    ctx.strokeStyle = 'rgba(0, 128, 128, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 54;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
  }

  // Soft Radial Glow in Top-Right
  const radGlow = ctx.createRadialGradient(width * 0.85, height * 0.15, 20, width * 0.85, height * 0.15, width * 0.50);
  radGlow.addColorStop(0, 'rgba(0, 128, 128, 0.10)');
  radGlow.addColorStop(0.7, 'rgba(0, 162, 162, 0.03)');
  radGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

/**
 * Dot Matrix Grid (seen in modern marketing posters)
 */
export function drawDotMatrix(ctx, x, y, w, h, spacing = 24, dotR = 2.5, color = 'rgba(0, 128, 128, 0.2)') {
  ctx.save();
  ctx.fillStyle = color;
  for (let px = x; px <= x + w; px += spacing) {
    for (let py = y; py <= y + h; py += spacing) {
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Perspective Warp Mesh Grid (seen in high-end tech posters like Skillmount)
 */
export function drawWarpMesh(ctx, width, height, color = 'rgba(0, 128, 128, 0.07)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;

  const lines = 14;
  for (let i = 0; i <= lines; i++) {
    const y = (height / lines) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.35, y + 25 * Math.sin(i), width * 0.65, y - 25 * Math.sin(i), width, y);
    ctx.stroke();
  }

  for (let i = 0; i <= lines; i++) {
    const x = (width / lines) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 25 * Math.sin(i), height * 0.35, x - 25 * Math.sin(i), height * 0.65, x, height);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Helper: Draw a decorative hanging ornament at (x, y)
 * Types: 'lantern' | 'bulb' | 'star' | 'diya' | 'bell' | 'beads'
 * Matches the user's festive hand-drawn sketch of hanging lights & ornaments
 */
export function getLayoutMetrics(width, height) {
  const isLandscape = width > height;
  const isSquare = Math.abs(width - height) < 50;
  const isStory = height / width > 1.7;
  const isPortrait = !isLandscape && !isSquare && !isStory;
  
  const scale = width / 1080;
  const padX = Math.round(width * (isLandscape ? 0.05 : 0.06));
  const padY = Math.round(height * (isLandscape ? 0.045 : 0.04));
  const contentW = width - (padX * 2);

  return {
    isLandscape,
    isSquare,
    isStory,
    isPortrait,
    scale,
    padX,
    padY,
    contentW
  };
}

export function renderStandardTopBar({
  ctx,
  width,
  height,
  post,
  brand,
  logoImg,
  style,
  padX,
  padY,
  isLandscape = false,
  accentColor = TEAL_PRIMARY
}) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const headerY = padY;
  const headerH = isLandscape ? 56 : 72;
  const barBottomY = headerY + headerH;

  // 1. Sleek Modern Header Background
  ctx.save();
  if (hasBg) {
    drawRoundRect(ctx, padX - 8, headerY - 8, (width - (padX * 2)) + 16, headerH + 16, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, barBottomY);
    ctx.beginPath();
    ctx.moveTo(0, barBottomY);
    ctx.lineTo(width, barBottomY);
    ctx.strokeStyle = 'rgba(0, 128, 128, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();

  // 2. Company Logo (Top-Left)
  if (logoImg && typeof logoImg === 'object' && logoImg.width) {
    const maxLogoH = headerH - 12;
    const maxLogoW = isLandscape ? 220 : 260;
    const scale = Math.min(maxLogoH / logoImg.height, maxLogoW / logoImg.width);
    const lw = logoImg.width * scale;
    const lh = logoImg.height * scale;
    const logoY = headerY + (headerH - lh) / 2;
    ctx.drawImage(logoImg, padX, logoY, lw, lh);
  } else {
    const compName = (brand?.companyName || 'INFINITETECH AI').toUpperCase();
    ctx.font = `900 ${isLandscape ? 18 : 22}px "Outfit", "Plus Jakarta Sans", sans-serif`;

    // Glowing Teal Status Dot
    ctx.beginPath();
    ctx.arc(padX + 8, headerY + headerH / 2, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.fill();

    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(compName, padX + 22, headerY + headerH / 2);
  }

  // 3. Category Pill Badge (Top-Right)
  const category = (post?.category || style?.category || 'general').toUpperCase();
  let badgeText = (post?.headlinePrefix || style?.badge || '').toUpperCase();
  if (!badgeText) {
    if (category.includes('HIRING')) badgeText = "WE'RE HIRING";
    else if (category.includes('PRODUCT')) badgeText = 'PRODUCT LAUNCH';
    else if (category.includes('FESTIVAL')) badgeText = 'FESTIVE GREETING';
    else if (category.includes('SERVICE')) badgeText = 'ENTERPRISE SERVICES';
    else if (category.includes('EDUCATION')) badgeText = 'CURRICULUM SPOTLIGHT';
    else if (category.includes('ROADMAP')) badgeText = 'CAREER TIMELINE';
    else badgeText = 'EXECUTIVE INSIGHT';
  }

  ctx.font = `800 ${isLandscape ? 12 : 14}px "Outfit", sans-serif`;
  const pillW = ctx.measureText(badgeText).width + (isLandscape ? 26 : 32);
  const pillH = isLandscape ? 34 : 40;
  const pillY = headerY + (headerH - pillH) / 2;
  const pillX = width - padX - pillW;

  drawRoundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.32)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2);

  ctx.restore();

  const contentTopY = barBottomY + (isLandscape ? 18 : 28);
  return { headerH, contentTopY };
}

export function renderStandardBottomBar({
  ctx,
  width,
  height,
  post,
  brand,
  style,
  padX,
  footerY,
  bottomH = 96,
  isLandscape = false,
  accentColor = TEAL_PRIMARY
}) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);

  // 1. Resolve Editable Call to Action & Contact Details
  let rawCta = (post?.cta || post?.ctaText || '').trim();
  if (!rawCta || rawCta.startsWith('#')) {
    rawCta = post?.source === 'groq' ? '' : 'Learn More →';
  }
  const btnText = rawCta.toUpperCase();

  const rawWebsite = (post?.website || post?.websiteUrl || brand?.websiteUrl || brand?.website || '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '')
    .trim();

  const actualFooterH = isLandscape ? 68 : 84;
  const footerTop = height - actualFooterH;

  // 2. Footer Background (Clean Minimalist Separation)
  ctx.save();
  if (hasBg) {
    drawRoundRect(ctx, padX - 8, footerTop - 4, (width - (padX * 2)) + 16, actualFooterH, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.20)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, footerTop, width, actualFooterH);
    ctx.beginPath();
    ctx.moveTo(0, footerTop);
    ctx.lineTo(width, footerTop);
    ctx.strokeStyle = 'rgba(0, 128, 128, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();

  // 3. CTA Button Pill (Left-aligned, rendered when non-empty)
  if (btnText) {
    ctx.font = `800 ${isLandscape ? 13 : 15}px "Outfit", sans-serif`;
    const btnMetrics = ctx.measureText(btnText);
    const btnH = isLandscape ? 40 : 48;
    const btnW = Math.min(width * 0.52, btnMetrics.width + (isLandscape ? 38 : 48));
    const btnY = footerTop + (actualFooterH - btnH) / 2;
    const btnX = padX;

    drawRoundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fillStyle = accentColor;
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btnText, btnX + btnW / 2, btnY + btnH / 2);
  }

  // 4. Company Website (Right-aligned with globe icon, rendered only when supplied)
  if (rawWebsite) {
    const webX = width - padX;
    const webY = footerTop + actualFooterH / 2;
    ctx.font = `700 ${isLandscape ? 13 : 15}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_DARK;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(rawWebsite, webX, webY);

    const webW = ctx.measureText(rawWebsite).width;
    drawGlobeIcon(ctx, webX - webW - 16, webY, isLandscape ? 13 : 15, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
  }

  ctx.restore();
  return { footerTop, footerY: footerTop };
}

export function drawPosterHeadline(ctx, {
  scriptAccent = '',
  kicker = '',
  headline = 'WE ARE HIRING',
  x = 60,
  y = 120,
  maxW = 550,
  initialFs = 78,
  minFs = 42,
  maxLines = 2,
  isLandscape = false,
  align = 'left'
}) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = y;

  // 1. Script Accent (e.g. "We are") in Caveat font
  if (scriptAccent) {
    ctx.font = `700 ${isLandscape ? 38 : 46}px "Caveat", "Kalam", cursive`;
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10;
    }
    ctx.fillText(scriptAccent, x, curY);
    ctx.shadowBlur = 0;
    curY += isLandscape ? 38 : 48;
  } else if (kicker) {
    // Technical kicker badge / pill
    ctx.font = `900 ${isLandscape ? 13 : 15}px "Outfit", sans-serif`;
    const kw = ctx.measureText(kicker.toUpperCase()).width + 24;
    drawRoundRect(ctx, align === 'center' ? x - kw / 2 : x, curY, kw, 28, 14);
    ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.35)' : TEAL_BG_TINT;
    ctx.fill();
    ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(kicker.toUpperCase(), align === 'center' ? x : x + 12, curY + 14);
    ctx.shadowBlur = 0;
    curY += 38;
  }

  // 2. Massive Main Headline with fitHeadline
  const hlFit = fitHeadline(ctx, headline, maxW, isLandscape ? 140 : 190, maxLines, initialFs, minFs, '"Outfit", "Bricolage Grotesque", sans-serif');

  ctx.font = `900 ${hlFit.fontSize}px "Outfit", "Bricolage Grotesque", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  hlFit.lines.forEach((line, idx) => {
    const lineY = curY + (idx * hlFit.lineHeight);

    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 2;
    }

    if (idx === 0) {
      // First line: pure white if background image, deep slate navy if clean white
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      ctx.fillText(line, x, lineY);
    } else {
      // Accent line: vibrant cyan/teal gradient if background image, classic teal if clean white
      const lineGrad = ctx.createLinearGradient(x, lineY, x + maxW, lineY);
      lineGrad.addColorStop(0, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
      lineGrad.addColorStop(1, hasBg ? '#5EEAD4' : TEAL_LIGHT);
      ctx.fillStyle = lineGrad;
      ctx.fillText(line, x, lineY);
    }
    ctx.shadowBlur = 0;
  });

  const totalHeight = (curY - y) + (hlFit.lines.length * hlFit.lineHeight);
  ctx.restore();

  return {
    totalHeight,
    bottomY: y + totalHeight,
    fontSize: hlFit.fontSize
  };
}

/**
 * 4b. Master Poster Tagline / Subtitle with High-Contrast Background Protection
 */
export function drawPosterTagline(ctx, tagline, x, y, maxW, align = 'left', fs = 22) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  ctx.font = `600 ${fs}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = hasBg ? '#F1F5F9' : TEXT_MUTED;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 1;
  }
  let curY = y;
  const lines = wrapText(ctx, tagline, maxW).slice(0, 2);
  lines.forEach(l => {
    ctx.fillText(l, x, curY);
    curY += fs + 10;
  });
  ctx.shadowBlur = 0;
  ctx.restore();
  return curY;
}

/**
 * 5. Signature Fluid Wave Ribbon (seen in AppX / hiring 2.jpg)
 * Draws a flowing curved wave down the right side with a clipping mask for photo / workspace
 */
export function drawFluidWaveHero(ctx, width, height, post, accentColor = TEAL_PRIMARY, topicImg = null) {
  ctx.save();
  const waveStartX = Math.round(width * 0.52);

  // Wave path
  ctx.beginPath();
  ctx.moveTo(waveStartX + 80, 0);
  ctx.bezierCurveTo(waveStartX - 40, height * 0.35, waveStartX - 80, height * 0.65, waveStartX + 20, height);
  ctx.lineTo(width, height);
  ctx.lineTo(width, 0);
  ctx.closePath();

  // Draw shadow
  ctx.shadowColor = 'rgba(0, 128, 128, 0.20)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = -8;
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Clip the right area inside the wave
  ctx.save();
  ctx.clip();

  // Wave gradient fill
  const waveGrad = ctx.createLinearGradient(waveStartX, 0, width, height);
  waveGrad.addColorStop(0, '#004D4D');
  waveGrad.addColorStop(0.5, TEAL_PRIMARY);
  waveGrad.addColorStop(1, '#002B2B');
  ctx.fillStyle = waveGrad;
  ctx.fillRect(waveStartX - 100, 0, width, height);

  // If user uploaded an image or topicImg available, draw it clipped inside the wave
  const waveImg = (post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width) ? post.uploadedImage : (post?.useImageInHero !== false && topicImg && topicImg.width ? topicImg : null);
  if (waveImg) {
    const img = waveImg;
    const waveW = width - waveStartX + 50;
    const scale = Math.max(waveW / img.width, height / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, waveStartX - 50 + (waveW - iw) / 2, (height - ih) / 2, iw, ih);

    // Subtle dark teal overlay for contrast
    const ov = ctx.createLinearGradient(waveStartX, 0, width, 0);
    ov.addColorStop(0, 'rgba(0, 77, 77, 0.65)');
    ov.addColorStop(1, 'rgba(0, 77, 77, 0.25)');
    ctx.fillStyle = ov;
    ctx.fillRect(waveStartX - 100, 0, width, height);
  } else {
    // Beautiful vector architectural lines inside wave
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.5;
    for (let r = 80; r < 500; r += 50) {
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.45, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Overlapping Circular Badge (e.g. </>) with triple layered glow rings
  const badgeCx = waveStartX - 10;
  const badgeCy = height * 0.46;
  const badgeR = 54;

  // Outer glowing ring
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, badgeR + 12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fill();

  // Inner white base
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Teal core ring
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, badgeR - 6, 0, Math.PI * 2);
  const ringGrad = ctx.createLinearGradient(badgeCx - badgeR, badgeCy - badgeR, badgeCx + badgeR, badgeCy + badgeR);
  ringGrad.addColorStop(0, TEAL_PRIMARY);
  ringGrad.addColorStop(1, TEAL_LIGHT);
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // Icon symbol </> in white
  ctx.font = '900 28px "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('</>', badgeCx, badgeCy);

  ctx.restore();
}

/**
 * 6. Signature Diagonal Cut Ribbon (seen in Skillmount / hiring 4.jpg)
 */
export function drawDiagonalHeroRibbon(ctx, width, height, post, accentColor = TEAL_PRIMARY, topicImg = null) {
  ctx.save();

  // Thick diagonal ribbon cutting across
  const p1 = { x: 0, y: height * 0.65 };
  const p2 = { x: width * 0.45, y: height * 0.42 };
  const p3 = { x: width, y: 0 };
  const p4 = { x: width, y: height * 0.18 };
  const p5 = { x: width * 0.45, y: height * 0.58 };
  const p6 = { x: 0, y: height * 0.82 };

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.lineTo(p5.x, p5.y);
  ctx.lineTo(p6.x, p6.y);
  ctx.closePath();

  // 3D Shadow
  ctx.shadowColor = 'rgba(0, 128, 128, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;

  const ribGrad = ctx.createLinearGradient(0, height * 0.8, width, 0);
  ribGrad.addColorStop(0, TEAL_PRIMARY);
  ribGrad.addColorStop(1, TEAL_LIGHT);
  ctx.fillStyle = ribGrad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // If user uploaded an image or topicImg available, clip it into the diagonal band
  const ribbonImg = (post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width) ? post.uploadedImage : (post?.useImageInHero !== false && topicImg && topicImg.width ? topicImg : null);
  if (ribbonImg) {
    ctx.save();
    ctx.clip();
    const img = ribbonImg;
    const scale = Math.max(width / img.width, height / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, (width - iw) / 2, (height - ih) / 2, iw, ih);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * 7. Specification Row (Icon Circle + Label + Bold Value + Divider)
 * Used in AppX, Codexaon, Skillmount, Devhive
 */
export function drawSpecificationRow(ctx, x, y, w, h = 64, iconType = 'briefcase', label = 'Experience:', value = '') {
  if (!value || !String(value).trim()) return false;
  ctx.save();

  // Solid circular icon container
  const iconR = 26;
  const iconCx = x + iconR;
  const iconCy = y + h / 2;

  ctx.beginPath();
  ctx.arc(iconCx, iconCy, iconR, 0, Math.PI * 2);
  const icGrad = ctx.createLinearGradient(iconCx - iconR, iconCy - iconR, iconCx + iconR, iconCy + iconR);
  icGrad.addColorStop(0, TEAL_PRIMARY);
  icGrad.addColorStop(1, TEAL_DARK);
  ctx.fillStyle = icGrad;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.28)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Render appropriate vector icon in white
  if (iconType === 'briefcase') {
    drawBriefcaseIcon(ctx, iconCx - 12, iconCy - 12, 24, '#FFFFFF');
  } else if (iconType === 'target') {
    drawTargetIcon(ctx, iconCx - 12, iconCy - 12, 24, '#FFFFFF');
  } else if (iconType === 'clock') {
    drawClockIcon(ctx, iconCx - 12, iconCy - 12, 24, '#FFFFFF');
  } else {
    drawCheckmarkIcon(ctx, iconCx - 12, iconCy - 12, 24, '#FFFFFF');
  }

  // Label & Value
  const textX = x + (iconR * 2) + 20;
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_MUTED;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 6;
  }
  ctx.fillText(label, textX, y + 6);

  ctx.font = '900 24px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.fillText(value, textX, y + 30);
  ctx.shadowBlur = 0;

  // Subtle divider line
  ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 128, 128, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(textX, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();

  ctx.restore();
}

/**
 * 8. 3D Floating Glossy Badge (e.g. </>, UI/UX, 🚀)
 */
export function drawFloatingGlossyBadge(ctx, cx, cy, size = 72, iconText = '</>', bgColor = TEAL_PRIMARY, iconColor = '#FFFFFF') {
  ctx.save();
  const half = size / 2;
  const r = size * 0.28;

  // 3D Drop Shadow
  ctx.shadowColor = 'rgba(0, 128, 128, 0.35)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;

  // Squircle base
  drawRoundRect(ctx, cx - half, cy - half, size, size, r);
  const bgGrad = ctx.createLinearGradient(cx - half, cy - half, cx + half, cy + half);
  bgGrad.addColorStop(0, TEAL_LIGHT);
  bgGrad.addColorStop(1, bgColor);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glass shine highlight on top-left
  ctx.beginPath();
  ctx.ellipse(cx - half * 0.25, cy - half * 0.4, half * 0.55, half * 0.3, -Math.PI / 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();

  // Icon symbol / text
  ctx.font = `900 ${Math.round(size * 0.40)}px "Outfit", sans-serif`;
  ctx.fillStyle = iconColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(iconText, cx, cy + 2);

  ctx.restore();
}

/**
 * 9. Tech Stack Pills Floating Bar (seen in hiring 2.jpg)
 */
export function drawTechStackPillsRow(ctx, x, y, w, h = 60, items = []) {
  const valid = (Array.isArray(items) ? items : []).map(i => String(i || '').trim()).filter(Boolean).slice(0, 4);
  if (valid.length === 0) return false;
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);

  // Floating pill container - NO white box on images!
  drawRoundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.40)' : '#FFFFFF';
  if (!hasBg) {
    ctx.shadowColor = 'rgba(0, 128, 128, 0.12)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.25)' : TEAL_BORDER;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Items separated by thin dividers
  const itemW = w / valid.length;

  valid.forEach((item, idx) => {
    const ix = x + (idx * itemW);
    const cx = ix + (itemW / 2);
    const cy = y + (h / 2);

    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(item, cx, cy);
    ctx.shadowBlur = 0;

    if (idx < valid.length - 1) {
      ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 128, 128, 0.18)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ix + itemW, y + 14);
      ctx.lineTo(ix + itemW, y + h - 14);
      ctx.stroke();
    }
  });

  ctx.restore();
}

/**
 * Feature Pills Row (e.g. [✓ Turn visitors into leads] [✓ Better UX & clear messaging] [✓ Strategic CTAs])
 */
/**
 * Truncate text with ellipsis if it exceeds max width
 */
export function truncateToWidth(ctx, text, maxW) {
  if (!text) return '';
  const str = String(text).trim();
  if (ctx.measureText(str).width <= maxW) return str;
  let low = 0;
  let high = str.length;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    const sub = str.slice(0, mid) + '...';
    if (ctx.measureText(sub).width <= maxW) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return str.slice(0, low) + '...';
}

export function drawFeaturePillsRow(ctx, x, y, pills = [], maxW = 1080) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const valid = (Array.isArray(pills) ? pills : []).slice(0, 4);
  if (valid.length === 0) {
    ctx.restore();
    return y;
  }

  const pillH = 44;
  let curX = x;
  let curY = y;

  valid.forEach((p) => {
    const rawLabel = (typeof p === 'object' && p !== null) ? (p.title || p.name || '') : String(p || '');
    let clean = rawLabel.replace(/^[✓•\-\*]\s*/, '').trim();
    if (!clean) return;

    // Truncate overly verbose labels so they fit nicely
    if (clean.length > 52) {
      clean = clean.slice(0, 49) + '...';
    }

    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(clean).width;
    const pillW = Math.min(maxW, textW + 64);

    // If pill overflows current line, wrap to next line!
    if (curX + pillW > x + maxW && curX > x) {
      curX = x;
      curY += pillH + 10;
    }

    drawRoundRect(ctx, curX, curY, pillW, pillH, pillH / 2);
    ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.75)' : TEAL_BG_TINT;
    ctx.fill();
    ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    drawCheckmarkIcon(ctx, curX + 16, curY + (pillH - 18) / 2, 18, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(clean, curX + 42, curY + pillH / 2);
    ctx.shadowBlur = 0;

    curX += pillW + 14;
  });

  ctx.restore();
  return curY + pillH + 20;
}

/**
 * Vector High-Conversion Website Dashboard Mockup
 */
export function drawVectorWebDashboard(ctx, x, y, w, h) {
  ctx.save();

  // Outer Browser Window Frame
  drawRoundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 128, 128, 0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = TEAL_BORDER;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top Browser Title Bar
  const titleBarH = 44;
  drawRoundRect(ctx, x, y, w, titleBarH, 18);
  ctx.fillStyle = TEAL_BG_TINT;
  ctx.fill();

  // 3 Window Control Dots (red, amber, teal)
  const dots = ['#F43F5E', '#F59E0B', TEAL_PRIMARY];
  dots.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(x + 24 + (i * 18), y + titleBarH / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // URL Bar in Browser
  const urlW = Math.round(w * 0.45);
  drawRoundRect(ctx, x + 90, y + 10, urlW, 24, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 128, 128, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🔒 https://www.infinitetechai.com/growth', x + 90 + urlW / 2, y + 22);

  // Dashboard Body Grid
  const bodyY = y + titleBarH + 16;
  const colW = Math.round((w - 56) / 3);

  // 3 Metric Stat Cards
  const stats = [
    { label: 'Conversion Lift', val: '+284%', badge: '🔥 Real ROI' },
    { label: 'Page Load Speed', val: '0.4s', badge: '⚡ Ultra Fast' },
    { label: 'Qualified Leads', val: '3.6x', badge: '📈 Scale' }
  ];

  stats.forEach((st, idx) => {
    const cardX = x + 16 + (idx * (colW + 12));
    drawRoundRect(ctx, cardX, bodyY, colW, 90, 12);
    ctx.fillStyle = idx === 0 ? TEAL_PRIMARY : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = TEAL_BORDER;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = idx === 0 ? '#CCFBF1' : TEXT_MUTED;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(st.label, cardX + 16, bodyY + 14);

    ctx.font = '900 32px "Outfit", sans-serif';
    ctx.fillStyle = idx === 0 ? '#FFFFFF' : TEAL_PRIMARY;
    ctx.fillText(st.val, cardX + 16, bodyY + 36);

    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = idx === 0 ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'right';
    ctx.fillText(st.badge, cardX + colW - 14, bodyY + 16);
  });

  // Conversion Area Chart in lower half
  const chartY = bodyY + 104;
  const chartW = w - 32;
  const chartH = h - (chartY - y) - 16;

  if (chartH > 60) {
    drawRoundRect(ctx, x + 16, chartY, chartW, chartH, 12);
    ctx.fillStyle = TEAL_BG_TINT;
    ctx.fill();
    ctx.strokeStyle = TEAL_BORDER;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Smooth Growth Curve
    ctx.beginPath();
    ctx.moveTo(x + 28, chartY + chartH - 20);
    ctx.bezierCurveTo(
      x + chartW * 0.35, chartY + chartH - 24,
      x + chartW * 0.60, chartY + 40,
      x + chartW - 28, chartY + 24
    );
    ctx.strokeStyle = TEAL_PRIMARY;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Chart Gradient Fill
    ctx.lineTo(x + chartW - 28, chartY + chartH - 10);
    ctx.lineTo(x + 28, chartY + chartH - 10);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
    fillGrad.addColorStop(0, 'rgba(0, 128, 128, 0.28)');
    fillGrad.addColorStop(1, 'rgba(0, 128, 128, 0.02)');
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Active Data Point Pulsing Dot
    ctx.beginPath();
    ctx.arc(x + chartW - 28, chartY + 24, 7, 0, Math.PI * 2);
    ctx.fillStyle = TEAL_PRIMARY;
    ctx.shadowColor = TEAL_PRIMARY;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

/**
 * 10. Clean White / Light Teal Specification Card
 */
export function drawWhiteTealCard({
  ctx,
  x,
  y,
  w,
  h,
  radius = 14,
  borderCol = TEAL_BORDER,
  bgCol = '#FFFFFF'
}) {
  ctx.save();
  const hasBg = Boolean(ctx.__hasBackgroundImage);

  if (hasBg) {
    // When background photo is active:
    // Respects cardOpacity and cardStyle ('minimal' | 'glass' | 'glow')
    // Eliminates clunky dark slate boxes in favor of ultra-clean floating glass!
    const cardOpacity = typeof ctx.__cardOpacity === 'number' ? ctx.__cardOpacity : 0.0;
    const cardStyle = ctx.__cardStyle || (cardOpacity <= 0.05 ? 'minimal' : 'glass');

    drawRoundRect(ctx, x, y, w, h, radius);

    if (cardStyle === 'minimal' || cardOpacity <= 0.05) {
      // 1. Floating Glass Backing: dark translucent tint ensures 100% crisp readability across light or dark photos!
      const sheerGrad = ctx.createLinearGradient(x, y, x, y + h);
      sheerGrad.addColorStop(0, 'rgba(15, 23, 42, 0.68)');
      sheerGrad.addColorStop(1, 'rgba(15, 23, 42, 0.82)');
      ctx.fillStyle = sheerGrad;
      ctx.fill();

      // Delicate illuminated glass border
      const borderGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      borderGrad.addColorStop(0, 'rgba(45, 212, 191, 0.70)');
      borderGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
      borderGrad.addColorStop(1, 'rgba(45, 212, 191, 0.50)');
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
      return;
    }

    if (cardStyle === 'glow') {
      // 2. Luminous Accent Glow
      const glowGrad = ctx.createLinearGradient(x, y, x, y + h);
      glowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      glowGrad.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
      ctx.fillStyle = glowGrad;
      ctx.shadowColor = borderCol || 'rgba(251, 191, 36, 0.50)';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = borderCol || 'rgba(251, 191, 36, 0.70)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
      return;
    }

    // 3. Apple/Linear Specular Glassmorphism (Default when opacity > 0)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    const effAlpha = Math.max(0.18, cardOpacity);
    const glassGrad = ctx.createLinearGradient(x, y, x, y + h);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    glassGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.05)');
    glassGrad.addColorStop(0.7, `rgba(15, 23, 42, ${effAlpha * 0.40})`);
    glassGrad.addColorStop(1, `rgba(15, 23, 42, ${effAlpha * 0.65})`);
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.shadowBlur = 0;

    const borderGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    borderGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    borderGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.20)');
    borderGrad.addColorStop(1, borderCol || 'rgba(45, 212, 191, 0.40)');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.restore();
    return;
  }

  // When no background image is active (Clean Corporate White mode):
  drawRoundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = bgCol || '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 128, 128, 0.08)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = borderCol || TEAL_BORDER;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
}

/**
 * Frosted White & Teal Card (alias for drawWhiteTealCard)
 */
export function drawGlassCard({
  ctx,
  x,
  y,
  w,
  h,
  radius = 14,
  borderCol = TEAL_BORDER,
  bgCol = 'rgba(255, 255, 255, 0.95)'
}) {
  drawWhiteTealCard({ ctx, x, y, w, h, radius, borderCol, bgCol });
}

/**
 * 3D Hardcover Book Mockup in Clean White & Teal (for Common-15)
 */
export function draw3dBookMockup(
  ctx,
  x,
  y,
  w,
  h,
  title = 'High Output Management',
  author = 'Executive Strategy',
  rating = 5,
  userCoverImg = null,
  accentColor = TEAL_PRIMARY
) {
  ctx.save();
  const spineW = Math.round(w * 0.12);
  const coverW = w - spineW;

  // Realistic Soft Drop Shadow
  ctx.shadowColor = 'rgba(0, 128, 128, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.04)';
  drawRoundRect(ctx, x + spineW + 8, y + 12, coverW, h, 10);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Pages Edge
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  drawRoundRect(ctx, x + spineW + coverW - 6, y + 8, 10, h - 16, 2);
  ctx.fill();
  ctx.stroke();

  // Book Spine
  const spineGrad = ctx.createLinearGradient(x, y, x + spineW, y);
  spineGrad.addColorStop(0, '#004D4D');
  spineGrad.addColorStop(0.7, TEAL_PRIMARY);
  spineGrad.addColorStop(1, '#006666');
  drawRoundRect(ctx, x, y, spineW, h, 6);
  ctx.fillStyle = spineGrad;
  ctx.fill();

  // Cover Front Face
  const coverX = x + spineW;
  const coverGrad = ctx.createLinearGradient(coverX, y, coverX + coverW, y + h);
  coverGrad.addColorStop(0, '#FFFFFF');
  coverGrad.addColorStop(1, '#F0FDFA');

  drawRoundRect(ctx, coverX, y, coverW, h, 8);
  ctx.fillStyle = coverGrad;
  ctx.fill();
  ctx.strokeStyle = TEAL_BORDER;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (userCoverImg && typeof userCoverImg === 'object' && userCoverImg.width) {
    ctx.save();
    ctx.beginPath();
    drawRoundRect(ctx, coverX + 4, y + 4, coverW - 8, h - 8, 6);
    ctx.clip();
    ctx.drawImage(userCoverImg, coverX + 4, y + 4, coverW - 8, h - 8);
    ctx.restore();
  } else {
    // Vector Cover Design
    drawRoundRect(ctx, coverX + 16, y + 24, coverW - 32, 34, 8);
    ctx.fillStyle = TEAL_BG_TINT;
    ctx.fill();
    ctx.strokeStyle = TEAL_PRIMARY;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '800 13px "Outfit", sans-serif';
    ctx.fillStyle = TEAL_PRIMARY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXECUTIVE READING LIST', coverX + coverW / 2, y + 41);

    ctx.font = '900 24px "Outfit", serif';
    ctx.fillStyle = TEXT_DARK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const lines = wrapText(ctx, title, coverW - 36).slice(0, 3);
    let titleY = y + 80;
    lines.forEach(l => {
      ctx.fillText(l, coverX + coverW / 2, titleY);
      titleY += 30;
    });

    const emblemY = titleY + 36;
    ctx.beginPath();
    ctx.arc(coverX + coverW / 2, emblemY, 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 128, 128, 0.08)';
    ctx.fill();
    ctx.strokeStyle = TEAL_PRIMARY;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = '700 20px "Outfit", sans-serif';
    ctx.fillStyle = TEAL_PRIMARY;
    ctx.textBaseline = 'middle';
    ctx.fillText('★', coverX + coverW / 2, emblemY);

    const starY = emblemY + 48;
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#F59E0B';
    ctx.fillText('★★★★★', coverX + coverW / 2, starY);

    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = TEXT_MUTED;
    ctx.fillText(author, coverX + coverW / 2, y + h - 38);
  }

  ctx.restore();
}

/**
 * Modern AI Readiness Speedometer Gauge
 */
export function drawSpeedometerGauge(ctx, cx, cy, radius = 100, percent = 94, label = 'AI READINESS INDEX') {
  ctx.save();
  const startAngle = Math.PI * 0.8;
  const endAngle = Math.PI * 2.2;
  const totalAngle = endAngle - startAngle;
  const activeAngle = startAngle + (totalAngle * (percent / 100));

  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0, 128, 128, 0.12)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.stroke();

  const grad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
  grad.addColorStop(0, TEAL_LIGHT);
  grad.addColorStop(1, TEAL_PRIMARY);
  ctx.strokeStyle = grad;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.40)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, activeAngle);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.font = '900 52px "Outfit", sans-serif';
  ctx.fillStyle = TEXT_DARK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${percent}%`, cx, cy - 8);

  ctx.font = '900 16px "Outfit", sans-serif';
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.fillText(label, cx, cy + 34);

  for (let i = 0; i <= 10; i++) {
    const tickAngle = startAngle + (totalAngle * (i / 10));
    const r1 = radius + 14;
    const r2 = radius + (i % 5 === 0 ? 24 : 18);
    const x1 = cx + Math.cos(tickAngle) * r1;
    const y1 = cy + Math.sin(tickAngle) * r1;
    const x2 = cx + Math.cos(tickAngle) * r2;
    const y2 = cy + Math.sin(tickAngle) * r2;

    ctx.lineWidth = i % 5 === 0 ? 2.5 : 1.2;
    ctx.strokeStyle = i % 5 === 0 ? TEAL_PRIMARY : 'rgba(0, 128, 128, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Soundwave audio visualizer bars in Teal
 */
export function drawAudioSoundwave(ctx, x, y, w, h, barCount = 18, color = TEAL_PRIMARY) {
  ctx.save();
  // Safe argument guard if caller passed color as 6th arg
  if (typeof barCount === 'string') {
    color = barCount;
    barCount = 18;
  }
  barCount = Number.isFinite(barCount) ? Math.max(6, Math.round(barCount)) : 18;

  // Support center-anchored coordinates if caller passed cx/cy
  const startX = (x > w && w > 0) ? (x - w / 2) : x;
  const startY = (y > h && h > 0) ? (y - h / 2) : y;

  const barW = Math.max(3, Math.floor(w / (barCount * 1.6)));
  const gap = Math.floor((w - (barCount * barW)) / (barCount - 1));
  const heights = [0.35, 0.65, 0.95, 0.45, 0.8, 1.0, 0.6, 0.85, 0.4, 0.75, 0.9, 0.5, 0.8, 0.65, 0.4, 0.9, 0.7, 0.45];

  for (let i = 0; i < barCount; i++) {
    const bh = Math.max(8, Math.round(h * (heights[i % heights.length] || 0.5)));
    const bx = startX + (i * (barW + gap));
    const by = startY + (h - bh) / 2;

    drawRoundRect(ctx, bx, by, barW, bh, barW / 2);
    const bgGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    bgGrad.addColorStop(0, '#5EEAD4');
    bgGrad.addColorStop(1, color || TEAL_PRIMARY);
    ctx.fillStyle = bgGrad;
    ctx.shadowColor = 'rgba(45, 212, 191, 0.50)';
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/**
 * Diya Oil Lamp Vector in Gold & Teal
 */
export function drawDiyaOilLamp(ctx, cx, cy, size = 70, accentColor = '#D97706') {
  ctx.save();
  const glowRad = ctx.createRadialGradient(cx, cy - size * 0.45, 4, cx, cy - size * 0.45, size * 0.6);
  glowRad.addColorStop(0, 'rgba(251, 191, 36, 0.9)');
  glowRad.addColorStop(0.5, 'rgba(245, 158, 11, 0.4)');
  glowRad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glowRad;
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.45, size * 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.7);
  ctx.quadraticCurveTo(cx + size * 0.22, cy - size * 0.35, cx, cy - size * 0.15);
  ctx.quadraticCurveTo(cx - size * 0.22, cy - size * 0.35, cx, cy - size * 0.7);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.55);
  ctx.quadraticCurveTo(cx + size * 0.1, cy - size * 0.3, cx, cy - size * 0.18);
  ctx.quadraticCurveTo(cx - size * 0.1, cy - size * 0.3, cx, cy - size * 0.55);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - size * 0.55, cy);
  ctx.quadraticCurveTo(cx, cy + size * 0.45, cx + size * 0.55, cy);
  ctx.quadraticCurveTo(cx + size * 0.45, cy - size * 0.08, cx, cy - size * 0.08);
  ctx.quadraticCurveTo(cx - size * 0.45, cy - size * 0.08, cx - size * 0.55, cy);
  const diyaGrad = ctx.createLinearGradient(cx - size * 0.5, cy, cx + size * 0.5, cy + size * 0.4);
  diyaGrad.addColorStop(0, '#B45309');
  diyaGrad.addColorStop(0.5, '#D97706');
  diyaGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = diyaGrad;
  ctx.fill();
  ctx.strokeStyle = TEAL_PRIMARY;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Fireworks Burst Vector
 */
export function drawFireworksBurst(ctx, cx, cy, radius = 45, color = TEAL_PRIMARY) {
  ctx.save();
  const sparks = 10;
  for (let i = 0; i < sparks; i++) {
    const angle = (i * (Math.PI * 2)) / sparks;
    const x1 = cx + Math.cos(angle) * (radius * 0.25);
    const y1 = cy + Math.sin(angle) * (radius * 0.25);
    const x2 = cx + Math.cos(angle) * radius;
    const y2 = cy + Math.sin(angle) * radius;

    ctx.strokeStyle = i % 2 === 0 ? color : '#D97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x2, y2, 3, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? color : '#F59E0B';
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Crescent Moon and Hanging Lanterns in Gold & Teal
 */
export function drawCrescentMoonAndLanterns(ctx, cx, cy, size = 60, color = TEAL_PRIMARY) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx + size * 0.2, cy - size * 0.08, size * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  const lx = cx - size * 0.35;
  const ly = cy + size * 0.35;
  ctx.strokeStyle = TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(lx, cy);
  ctx.lineTo(lx, ly);
  ctx.stroke();

  drawRoundRect(ctx, lx - 8, ly, 16, 22, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = TEAL_PRIMARY;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(lx, ly + 11, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.restore();
}

/**
 * Calculate dynamic card height to evenly distribute remaining vertical space
 */
export function calculateDynamicCardHeight({
  availableH,
  itemCount = 3,
  gap = 14,
  minCardH = 64,
  maxCardH = 160
}) {
  const count = Math.max(1, itemCount);
  const totalGaps = gap * (count - 1);
  const idealH = Math.floor((availableH - totalGaps) / count);
  return Math.min(maxCardH, Math.max(minCardH, idealH));
}

/**
 * Draw a vertically distributed stack of dynamic cards that fills to footerY
 */
export function drawDynamicVerticalCards({
  ctx,
  items,
  x,
  startY,
  w,
  footerY,
  gap = 14,
  showIndex = true,
  icon = 'check',
  accentColor = TEAL_PRIMARY
}) {
  const count = Math.max(1, Math.min(items.length, 5));
  const availableH = footerY - startY - 14;
  const cardH = calculateDynamicCardHeight({ availableH, itemCount: count, gap });

  let curY = startY;
  items.slice(0, count).forEach((item, idx) => {
    drawWhiteTealCard({ ctx, x, y: curY, w, h: cardH, radius: 14 });

    const badgeSize = Math.min(42, Math.max(32, Math.floor(cardH * 0.45)));
    const badgeX = x + 18;
    const badgeY = curY + (cardH - badgeSize) / 2;

    drawRoundRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 10);
    ctx.fillStyle = TEAL_BG_TINT;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (showIndex) {
      ctx.font = '900 18px "Outfit", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, badgeX + badgeSize / 2, badgeY + badgeSize / 2);
    } else {
      drawCheckmarkIcon(ctx, badgeX + badgeSize / 2, badgeY + badgeSize / 2, 20, accentColor);
    }

    const textX = badgeX + badgeSize + 16;
    const textW = w - (badgeSize + 52);
    const itemText = typeof item === 'string' ? item : (item.title || item.k || '');
    const subText = typeof item === 'object' ? (item.desc || item.v || '') : '';

    if (subText) {
      ctx.font = '900 19px "Outfit", sans-serif';
      ctx.fillStyle = TEXT_DARK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(itemText, textX, curY + 16);

      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = TEXT_MUTED;
      wrapText(ctx, subText, textW).slice(0, 2).forEach((l, li) => {
        ctx.fillText(l, textX, curY + 42 + (li * 20));
      });
    } else {
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = TEXT_DARK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lines = wrapText(ctx, itemText, textW);
      if (lines.length === 1) {
        ctx.fillText(lines[0], textX, curY + cardH / 2);
      } else {
        ctx.fillText(lines[0], textX, curY + cardH / 2 - 12);
        ctx.fillText(lines[1], textX, curY + cardH / 2 + 14);
      }
    }

    curY += cardH + gap;
  });

  return curY;
}
