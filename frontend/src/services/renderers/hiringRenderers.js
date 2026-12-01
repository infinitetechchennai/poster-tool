/**
 * Dedicated Multi-Layout Canvas Renderers for 10 Hiring & Recruitment Templates
 * 
 * Guaranteed:
 * - 100% Bespoke, full-bleed layouts for every single hiring template (hiring-01 to hiring-10).
 * - ZERO empty white space: Every single poster fills the canvas from header to footer with high-value content.
 * - Real-time dynamic updates: Keystrokes in role, experience, location, salary update immediately.
 * - High-contrast corporate White & Infinitetech Teal (#008080) aesthetic.
 */

import {
  drawRoundRect,
  wrapText,
  fitHeadline,
  drawCheckmarkIcon,
  drawBriefcaseIcon,
  drawTargetIcon,
  drawZapIcon,
  drawSparkleIcon,
  drawClockIcon
} from '../../utils/textLayout.js';

import {
  TEAL_PRIMARY,
  TEAL_DARK,
  TEAL_LIGHT,
  TEAL_BG_TINT,
  TEAL_BORDER,
  TEXT_DARK,
  TEXT_MUTED,
  renderPosterBackground,
  renderStandardTopBar,
  renderStandardBottomBar,
  drawPosterHeadline,
  drawFluidWaveHero,
  drawDiagonalHeroRibbon,
  drawSpecificationRow,
  drawTechStackPillsRow,
  drawWhiteTealCard
} from './sharedRendererUtils.js';

export async function renderHiringTemplate({
  id,
  canvas,
  ctx,
  width,
  height,
  post,
  style,
  brand,
  logoImg,
  topicImg,
  isLandscape
}) {
  const padX = Math.round(width * (isLandscape ? 0.05 : 0.055));
  const padY = Math.round(height * (isLandscape ? 0.045 : 0.04));

  const isGroq = post?.source === 'groq';
  const role = (post?.role || post?.headline || (isGroq ? '' : 'Senior DevOps & Cloud Architect')).trim();
  const exp = post?.experience ? String(post.experience).trim() : (isGroq ? '' : '3 - 5 Years');
  const loc = post?.location ? String(post.location).trim() : (isGroq ? '' : 'Bengaluru / Hybrid');
  const rawSalary = post?.salary || post?.highlight_metric || null;
  const salary = rawSalary && String(rawSalary).trim() ? String(rawSalary).trim() : null;
  const qualification = post?.qualification ? String(post.qualification).trim() : (isGroq ? '' : 'Graduate / B.Tech');
  const empVal = post?.employmentType || post?.jobType || '';
  const employmentType = empVal && String(empVal).trim() ? String(empVal).trim() : (isGroq ? '' : 'Full-Time');
  const techStack = Array.isArray(post?.techStack)
    ? post.techStack.map(t => String(t).trim()).filter(Boolean).slice(0, 4)
    : (isGroq ? [] : ['AWS', 'Kubernetes', 'Docker', 'Terraform']);
  const requirements = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints
    : (isGroq ? [] : [
      'Solid knowledge of modern technologies and frameworks.',
      'Build scalable and high-performance applications.',
      'Work collaboratively in a cross-functional team.'
    ]);

  // Background pattern per template
  const bgPattern = id === 'hiring-01' ? 'warp-mesh' : 'dots';

  // 1. Clean White & Light Teal Background
  await renderPosterBackground({
    ctx,
    width,
    height,
    post,
    style,
    accentColor: TEAL_PRIMARY,
    pattern: bgPattern,
    topicImg
  });

  // 2. Top Branding Bar in White & Teal (Wavy Header matching User Sketch)
  const { contentTopY } = renderStandardTopBar({
    ctx,
    width,
    height,
    post,
    brand,
    logoImg,
    style,
    padX,
    padY,
    isLandscape,
    accentColor: TEAL_PRIMARY
  });

  const footerY = height - padY - (isLandscape ? 80 : 96);

  // 3. Layout Dispatcher based on template ID
  if (id === 'hiring-02') {
    await renderHiringAppXFluid({ ctx, width, height, post, style, role, exp, loc, salary, employmentType, techStack, requirements, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'hiring-03') {
    await renderHiringCodexaonAlert({ ctx, width, height, post, style, role, exp, loc, salary, qualification, techStack, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-04') {
    await renderHiringNatdemyStudio({ ctx, width, height, post, style, role, exp, loc, salary, qualification, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-05') {
    await renderHiringMagazine({ ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-06') {
    await renderHiringDirectoryGrid({ ctx, width, height, post, style, role, exp, loc, salary, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-07') {
    await renderHiringBoardingPass({ ctx, width, height, post, style, role, exp, loc, salary, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-08') {
    await renderHiringGlobalNomad({ ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-09') {
    await renderHiringTerminalIDE({ ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-10') {
    await renderHiringExecutiveLeadership({ ctx, width, height, post, style, role, exp, loc, salary, qualification, requirements, padX, contentTopY, footerY, isLandscape });
  } else if (id === 'hiring-11') {
    await renderHiringScallopCloud({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'hiring-12') {
    await renderHiringDiagonalSCurve({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'hiring-13') {
    await renderHiringMountainCanopy({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'hiring-14') {
    await renderHiringUpwardArc({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'hiring-15') {
    await renderHiringSteppedShelf({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg });
  } else {
    // hiring-01 & default
    await renderHiringSkillmountSplit({ ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, requirements, padX, contentTopY, footerY, isLandscape, topicImg });
  }

  // 4. Bottom Call To Action & Contact Capsule
  renderStandardBottomBar({
    ctx,
    width,
    height,
    post,
    brand,
    style,
    padX,
    footerY,
    bottomH: isLandscape ? 80 : 96,
    isLandscape,
    accentColor: TEAL_PRIMARY
  });
}

/**
 * HIRING-01: Skillmount Perspective Split (Diagonal Velocity Ribbon)
 */
async function renderHiringSkillmountSplit({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, requirements, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);

  // 1. Draw Diagonal Hero Ribbon across top-right to bottom-left
  drawDiagonalHeroRibbon(ctx, width, height, post, TEAL_PRIMARY, topicImg);

  // 2. Right-side Executive Recruitment Card Layout
  const contentLeftX = Math.round(width * (isLandscape ? 0.40 : 0.44));
  const contentW = width - contentLeftX - padX;

  // Frosted high-contrast card plate behind right column
  const cardPad = 16;
  const cardX = contentLeftX - cardPad;
  const cardY = contentTopY + 4;
  const cardW = contentW + (cardPad * 2);
  const cardH = footerY - cardY - 6;

  drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.90)' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.35)' : 'rgba(0, 128, 128, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let curY = cardY + 20;

  // Executive Hiring Kicker Badge (Clean B2B styling, no cursive handwriting)
  const kicker = "WE'RE HIRING";
  ctx.font = '900 13px "Outfit", sans-serif';
  const kw = ctx.measureText(kicker).width + 24;
  drawRoundRect(ctx, contentLeftX, curY, kw, 26, 13);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.35)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(kicker, contentLeftX + 12, curY + 13);
  curY += 36;

  // Role Hero Title with dynamic fit
  const hlFit = fitHeadline(ctx, role, contentW, 110, 2, 42, 28, '"Outfit", sans-serif');
  ctx.font = `900 ${hlFit.fontSize}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  hlFit.lines.forEach((line, idx) => {
    ctx.fillText(line, contentLeftX, curY);
    curY += hlFit.lineHeight;
  });
  curY += 10;

  // 3. Specifications Grid (Strictly factual: only render supplied details)
  const isGroq = post?.source === 'groq';
  const specW = Math.round((contentW - 12) / 2);
  const specH = 42;
  const rawSpecs = [
    qualification ? { k: '🎓', l: 'Qualification', v: qualification } : null,
    exp ? { k: '💼', l: 'Experience', v: exp } : null,
    loc ? { k: '📍', l: 'Location', v: loc } : null,
    salary ? { k: '💰', l: 'Salary', v: salary } : (employmentType ? { k: '💼', l: 'Type', v: employmentType } : null)
  ].filter(Boolean);

  if (rawSpecs.length > 0) {
    rawSpecs.forEach((s, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = contentLeftX + (col * (specW + 12));
      const sy = curY + (row * (specH + 8));

      drawRoundRect(ctx, sx, sy, specW, specH, 8);
      ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 128, 128, 0.05)';
      ctx.fill();
      ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 128, 128, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '700 11px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${s.k}  ${s.l.toUpperCase()}`, sx + 10, sy + 5);

      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      const valText = wrapText(ctx, s.v, specW - 20)[0] || s.v;
      ctx.fillText(valText, sx + 10, sy + 22);
    });
    const rowsUsed = Math.ceil(rawSpecs.length / 2);
    curY += (specH * rowsUsed) + ((rowsUsed - 1) * 8) + 14;
  } else if (post?.tagline) {
    // Render Groq supporting role subheadline cleanly when operational metadata wasn't supplied
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_MUTED;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tagLines = wrapText(ctx, post.tagline, contentW).slice(0, 3);
    tagLines.forEach((tl) => {
      ctx.fillText(tl, contentLeftX, curY);
      curY += 20;
    });
    curY += 12;
  }

  // 4. Requirements & Highlights Section (or Role Summary if requirements omitted)
  const hasTechPills = Array.isArray(techStack) && techStack.length > 0;
  const techPillsH = hasTechPills ? 44 : 0;
  const availReqH = Math.max(120, footerY - curY - techPillsH - (hasTechPills ? 20 : 10));

  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements
    : (isGroq ? [] : [
      'Solid knowledge of modern technologies and frameworks.',
      'Build scalable and high-performance applications.',
      'Work collaboratively in a cross-functional team.'
    ]);

  if (reqList.length > 0) {
    drawRoundRect(ctx, contentLeftX, curY, contentW, availReqH, 12);
    ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 128, 128, 0.03)';
    ctx.fill();
    ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.28)' : 'rgba(0, 128, 128, 0.15)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '800 12.5px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText("KEY CRITERIA & FOCUS", contentLeftX + 14, curY + 12);

    const displayItems = reqList.slice(0, 3);
    let bY = curY + 36;
    const itemGap = Math.floor((availReqH - 64) / Math.max(1, displayItems.length));

    displayItems.forEach((req) => {
      drawCheckmarkIcon(ctx, contentLeftX + 20, bY + 8, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#F1F5F9' : TEXT_DARK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const cleanReq = String(req).replace(/^[✓•\-\*]\s*/, '').trim();
      const line = wrapText(ctx, cleanReq, contentW - 46)[0] || cleanReq;
      ctx.fillText(line, contentLeftX + 34, bY + 8);
      bY += itemGap;
    });

    if (reqList.length > 3) {
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#94A3B8' : TEXT_MUTED;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`+ ${reqList.length - 3} more requirements detailed in post caption ↓`, contentLeftX + 16, curY + availReqH - 8);
    }

    curY += availReqH + 10;
  } else if (post?.description || post?.keyMessage) {
    const summaryText = (post.description || post.keyMessage).trim();
    drawRoundRect(ctx, contentLeftX, curY, contentW, Math.min(availReqH, 160), 12);
    ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 128, 128, 0.03)';
    ctx.fill();
    ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.28)' : 'rgba(0, 128, 128, 0.15)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#F1F5F9' : TEXT_DARK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let sY = curY + 18;
    wrapText(ctx, summaryText, contentW - 32).slice(0, 5).forEach((l) => {
      ctx.fillText(l, contentLeftX + 16, sY);
      sY += 22;
    });
    curY += Math.min(availReqH, 160) + 12;
  }

  // 5. Tech Stack Pills Row (only drawn if non-empty)
  if (hasTechPills) {
    drawTechStackPillsRow(ctx, contentLeftX, curY, contentW, techPillsH, techStack);
  }
}

async function renderHiringAppXFluid({
  ctx, width, height, post, style, role, exp, loc, salary, employmentType, techStack, requirements, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  drawFluidWaveHero(ctx, width, height, post, TEAL_PRIMARY, topicImg);

  const leftW = Math.round(width * 0.48);
  let curY = contentTopY + 12;

  // "AppX is Hiring!"
  ctx.font = '900 76px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 12;
  }
  ctx.fillText('AppX', padX, curY);
  ctx.shadowBlur = 0;
  curY += 74;

  const hlGrad = ctx.createLinearGradient(padX, curY, padX + 280, curY);
  hlGrad.addColorStop(0, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
  hlGrad.addColorStop(1, hasBg ? '#5EEAD4' : TEAL_LIGHT);
  ctx.fillStyle = hlGrad;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 12;
  }
  ctx.fillText('is Hiring!', padX, curY);
  ctx.shadowBlur = 0;
  curY += 86;

  // Role Pill Badge
  ctx.font = '900 22px "Outfit", sans-serif';
  const roleTextW = ctx.measureText(role).width;
  const pillW = Math.min(leftW, roleTextW + 48);
  const pillH = 48;

  drawRoundRect(ctx, padX, curY, pillW, pillH, 12);
  const pillGrad = ctx.createLinearGradient(padX, curY, padX + pillW, curY + pillH);
  pillGrad.addColorStop(0, TEAL_PRIMARY);
  pillGrad.addColorStop(1, TEAL_DARK);
  ctx.fillStyle = pillGrad;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.3)';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(role, padX + 22, curY + pillH / 2);
  ctx.textBaseline = 'alphabetic';
  curY += pillH + 26;

  // Specification Rows (strictly omit empty fields)
  const isGroq = post?.source === 'groq';
  const rowH = 46;
  if (drawSpecificationRow(ctx, padX, curY, leftW - 20, rowH, 'briefcase', 'Experience:', exp)) curY += rowH + 10;
  if (drawSpecificationRow(ctx, padX, curY, leftW - 20, rowH, 'target', 'Mode:', loc)) curY += rowH + 10;
  if (drawSpecificationRow(ctx, padX, curY, leftW - 20, rowH, 'clock', 'Employment:', employmentType)) curY += rowH + 20;

  // Requirements Checklist Section (What We're Looking For)
  const reqList02 = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (isGroq ? [] : [
      'Solid knowledge of modern technologies and frameworks.',
      'Build scalable and high-performance applications.',
      'Work collaboratively in a cross-functional team.'
    ]);

  if (reqList02.length > 0) {
    const reqBoxH02 = Math.max(130, Math.min(210, footerY - curY - 68));
    drawRoundRect(ctx, padX, curY, leftW - 20, reqBoxH02, 12);
    ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.75)' : 'rgba(0, 128, 128, 0.05)';
    ctx.fill();
    ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.40)' : 'rgba(0, 128, 128, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '800 11.5px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.fillText("WHAT WE'RE LOOKING FOR", padX + 14, curY + 12);

    const reqGap02 = Math.min(26, Math.max(20, Math.floor((reqBoxH02 - 38) / Math.max(1, reqList02.length))));
    let bY2 = curY + 30;
    reqList02.forEach((req) => {
      drawCheckmarkIcon(ctx, padX + 20, bY2 + 6, 11, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
      ctx.font = `${reqList02.length > 4 ? '600 11.5px' : '600 12.5px'} "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      ctx.textBaseline = 'middle';
      const cleanReq = String(req).replace(/^[✓•\-\*]\s*/, '').trim();
      const shortReq = wrapText(ctx, cleanReq, leftW - 65)[0] || cleanReq;
      ctx.fillText(shortReq, padX + 32, bY2 + 6);
      bY2 += reqGap02;
    });
    curY += reqBoxH02 + 14;
  }

  // Tech Stack Row
  drawTechStackPillsRow(ctx, padX, curY, width - (padX * 2) - 80, 50, techStack);
}

/**
 * HIRING-03: Codexaon Urgent Alert with Megaphone
 */
async function renderHiringCodexaonAlert({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, techStack, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  // Megaphone Badge
  drawRoundRect(ctx, padX, curY, 210, 42, 10);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '900 16px "Outfit", sans-serif';
  ctx.fillStyle = '#854D0E';
  ctx.fillText('📢  HIRING ALERT', padX + 20, curY + 26);
  curY += 56;

    // Massive Headline (High contrast on background photos)
  ctx.font = '900 52px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 2;
  }
  ctx.fillText('WE ARE CURRENTLY HIRING', padX, curY);
  ctx.shadowBlur = 0;
  curY += 60;

  // Role Capsule
  const roleText = `${role.toUpperCase()}!`;
  ctx.font = '900 42px "Outfit", sans-serif';
  const rW = ctx.measureText(roleText).width + 48;
  drawRoundRect(ctx, padX, curY, Math.min(maxW, rW), 62, 14);
  const rGrad = ctx.createLinearGradient(padX, curY, padX + rW, curY + 62);
  rGrad.addColorStop(0, TEAL_PRIMARY);
  rGrad.addColorStop(1, TEAL_LIGHT);
  ctx.fillStyle = rGrad;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.35)';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(roleText, padX + 24, curY + 44);
  curY += 80;

  // Subtitle (Luminous light slate on background photo)
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = hasBg ? '#F1F5F9' : TEXT_MUTED;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 1;
  }
  ctx.fillText('Join an agile team building mission-critical AI systems with competitive equity & bonuses. 🚀', padX, curY);
  ctx.shadowBlur = 0;
  curY += 36;

  // 4-Card Specification Grid (2x2) with Frosted Contrast Glass
  const cardW = Math.round((maxW - 20) / 2);
  const specs = [
    role ? { l: 'Role Scope', v: role } : null,
    loc ? { l: 'Location', v: loc } : null,
    exp ? { l: 'Experience', v: exp } : null,
    qualification ? { l: 'Eligibility', v: qualification } : null,
    salary ? { l: 'Compensation', v: salary } : null
  ].filter(Boolean).slice(0, 4);

  specs.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = padX + (col * (cardW + 20));
    const cy = curY + (row * 68);

    drawWhiteTealCard({ ctx, x: cx, y: cy, w: cardW, h: 58, radius: 12 });
    drawCheckmarkIcon(ctx, cx + 16, cy + 18, 22, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEXT_MUTED;
    ctx.fillText(s.l, cx + 48, cy + 20);

    ctx.font = '800 16px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(s.v, cx + 48, cy + 42);
    ctx.shadowBlur = 0;
  });
  curY += specs.length > 0 ? (Math.ceil(specs.length / 2) * 68) + 20 : 12;

    // Dynamic Requirements / Criteria Badges (All 6 items supported)
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : ['Introductory Screen', 'Technical Deep-Dive', 'Formal Offer']);

  const steps = reqList.map((req, idx) => {
    const cleanStr = String(req).replace(/^[✓•\-\*]\s*/, '').trim();
    const colonIdx = cleanStr.indexOf(':');
    let title = `Criteria 0${idx + 1}`;
    let desc = cleanStr;
    if (colonIdx > 0) {
      title = cleanStr.slice(0, colonIdx).trim();
      desc = cleanStr.slice(colonIdx + 1).trim();
    }
    return { num: `0${idx + 1}`, title, desc };
  });

  const numCols = steps.length > 3 ? 3 : Math.max(1, steps.length);
  const stepW = Math.round((maxW - (12 * (numCols - 1))) / numCols);
  const cardH = steps.length > 3 ? 62 : 72;
  const numRows = Math.ceil(steps.length / numCols);

  steps.forEach((st, idx) => {
    const col = idx % numCols;
    const row = Math.floor(idx / numCols);
    const sx = padX + (col * (stepW + 12));
    const sy = curY + (row * (cardH + 8));

    drawWhiteTealCard({ ctx, x: sx, y: sy, w: stepW, h: cardH, radius: 12 });

    const badgeSz = steps.length > 3 ? 30 : 38;
    drawRoundRect(ctx, sx + 10, sy + 10, badgeSz, badgeSz, 8);
    ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT;
    ctx.fill();
    if (hasBg) {
      ctx.strokeStyle = '#2DD4BF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.font = '900 13px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.num, sx + 10 + badgeSz / 2, sy + 10 + badgeSz / 2);
    ctx.textAlign = 'left';

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.fillText(st.title, sx + badgeSz + 16, sy + 16);

    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
    const descShort = wrapText(ctx, st.desc, stepW - badgeSz - 24)[0] || st.desc;
    ctx.fillText(descShort, sx + badgeSz + 16, sy + 34);
  });
  curY += (numRows * (cardH + 8)) + 12;

  // Tech Chips Row
  drawTechStackPillsRow(ctx, padX, curY, maxW, 50, techStack);
}

/**
 * HIRING-04: Natdemy Studio
 */
async function renderHiringNatdemyStudio({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const cx = width / 2;
  const maxW = width - padX * 2;
  let curY = contentTopY + 10;

  // Script "We are"
  ctx.font = '700 52px "Caveat", "Kalam", cursive';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 10;
  }
  ctx.fillText('We are', cx, curY);
  ctx.shadowBlur = 0;
  curY += 50;

  // Massive 2-Tone HIRING
  ctx.font = '900 108px "Outfit", "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 16;
  }
  ctx.fillText('HIRING', cx, curY);
  ctx.shadowBlur = 0;
  curY += 108;

  // Role Title
  ctx.font = '900 32px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 8;
  }
  ctx.fillText(role.toUpperCase(), cx, curY);
  ctx.shadowBlur = 0;
  curY += 46;

  // Center Vacancy Card
  const cardW = 240;
  const cardH = 120;
  drawRoundRect(ctx, cx - cardW / 2, curY, cardW, cardH, 16);
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.35)';
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.font = '900 68px "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('3', cx, curY + 66);

  ctx.font = '800 14px "Outfit", sans-serif';
  ctx.fillStyle = TEAL_BG_TINT;
  ctx.fillText('OPEN VACANCIES', cx, curY + 100);
  curY += cardH + 34;

  // 4 Specs Badges (2x2 grid)
  const specW = Math.round((maxW - 20) / 2);
  const specs = [
    exp ? { l: 'Experience', v: exp } : null,
    loc ? { l: 'Location', v: loc } : null,
    qualification ? { l: 'Eligibility', v: qualification } : null,
    salary ? { l: 'Compensation', v: salary } : null
  ].filter(Boolean);

  specs.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = padX + (col * (specW + 20));
    const sy = curY + (row * 56);

    drawRoundRect(ctx, sx, sy, specW, 46, 12);
    ctx.fillStyle = idx % 2 === 0 ? TEAL_PRIMARY : (hasBg ? 'rgba(15, 23, 42, 0.65)' : '#DCFCE7');
    ctx.fill();
    ctx.strokeStyle = idx % 2 === 0 ? '#2DD4BF' : (hasBg ? 'rgba(255, 255, 255, 0.25)' : '#22C55E');
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '800 15px "Outfit", sans-serif';
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : (hasBg ? '#FFFFFF' : '#15803D');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${s.l}: ${s.v}`, sx + specW / 2, sy + 23);
    ctx.textBaseline = 'alphabetic';
  });
  curY += specs.length > 0 ? (Math.ceil(specs.length / 2) * 56) + 18 : 12;

  // Requirements Checklist Section (What We're Looking For - Multi-row grid)
  const reqList04 = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : ['100% Remote Options', 'Annual Training Budget', 'Health Insurance']);
  const numCols04 = reqList04.length > 3 ? 3 : Math.max(1, reqList04.length);
  const perkW04 = Math.round((maxW - (12 * (numCols04 - 1))) / numCols04);
  const cardH04 = 40;
  const numRows04 = Math.ceil(reqList04.length / numCols04);

  reqList04.forEach((p, idx) => {
    const col = idx % numCols04;
    const row = Math.floor(idx / numCols04);
    const px = padX + (col * (perkW04 + 12));
    const py = curY + (row * (cardH04 + 8));

    drawWhiteTealCard({ ctx, x: px, y: py, w: perkW04, h: cardH04, radius: 12 });

    ctx.font = '800 11.5px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cleanP = String(p).replace(/^[✓•\-\*]\s*/, '').trim();
    const shortP = wrapText(ctx, cleanP, perkW04 - 20)[0] || cleanP;
    ctx.fillText(`✓ ${shortP}`, px + perkW04 / 2, py + cardH04 / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });
  curY += (numRows04 * (cardH04 + 8)) + 12;
}

/**
 * HIRING-05: Howow Editorial Magazine
 */
async function renderHiringMagazine({
  ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const cx = width / 2;
  let curY = contentTopY + 10;

  const magW = Math.round(width * 0.74);
  const magH = footerY - curY - 16;
  const magX = cx - magW / 2;

  drawWhiteTealCard({ ctx, x: magX, y: curY, w: magW, h: magH, radius: 20 });

  let textY = curY + 38;
  ctx.font = '900 68px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 10;
  }
  ctx.textAlign = 'center';
  ctx.fillText("WE'RE", cx, textY);
  ctx.shadowBlur = 0;
  textY += 66;

  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.fillText('HIRING', cx, textY);
  textY += 80;

  // Role Pill
  const pW = magW - 64;
  drawRoundRect(ctx, cx - pW / 2, textY, pW, 52, 12);
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.fill();

  ctx.font = '900 22px "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(role.toUpperCase(), cx, textY + 34);
  textY += 76;

  // Large Experience Callout (only if supplied)
  if (exp) {
    ctx.font = '900 52px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 8;
    }
    ctx.fillText(exp.toUpperCase(), cx, textY);
    ctx.shadowBlur = 0;
    textY += 46;
  }

  const metaParts05 = [
    loc ? `Location: ${loc}` : '',
    salary ? `Salary: ${salary}` : ''
  ].filter(Boolean);
  if (metaParts05.length > 0) {
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
    ctx.fillText(metaParts05.join('  •  '), cx, textY);
    textY += 44;
  } else {
    textY += 16;
  }

  // Requirements Checklist Section (What We're Looking For - Centered 2-col or 3-col grid)
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : ['Direct C-Suite Access', 'High-Impact Products', 'Generous Equity']);
  if (reqList.length > 0) {
    const numCols = reqList.length > 3 ? 2 : Math.max(1, reqList.length);
    const bW = Math.round((pW - (10 * (numCols - 1))) / numCols);
    const cardH = 38;
    const numRows = Math.ceil(reqList.length / numCols);

    reqList.forEach((p, idx) => {
      const col = idx % numCols;
      const row = Math.floor(idx / numCols);
      const bx = (cx - pW / 2) + (col * (bW + 10));
      const by = textY + (row * (cardH + 8));

      drawRoundRect(ctx, bx, by, bW, cardH, 10);
      ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.35)' : TEAL_BG_TINT;
      ctx.fill();
      ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_BORDER;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '800 12px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cleanP = String(p).replace(/^[✓•\-\*]\s*/, '').trim();
      const shortP = wrapText(ctx, cleanP, bW - 16)[0] || cleanP;
      ctx.fillText(`✓ ${shortP}`, bx + bW / 2, by + cardH / 2);
      ctx.textBaseline = 'alphabetic';
    });
    textY += (numRows * (cardH + 8)) + 14;
  }

  // Tech Platforms Row
  drawTechStackPillsRow(ctx, magX + 24, textY, magW - 48, 48, techStack);
}

/**
 * HIRING-06: 4-Role Job Directory Grid
 */
async function renderHiringDirectoryGrid({
  ctx, width, height, post, style, role, exp, loc, salary, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const isGroq = post?.source === 'groq';
  let curY = contentTopY;
  const maxW = width - padX * 2;

  ctx.font = '900 48px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 10;
  }
  ctx.textAlign = 'left';
  ctx.fillText(isGroq ? 'NOW HIRING' : 'WE ARE HIRING ACROSS TEAMS', padX, curY);
  ctx.shadowBlur = 0;
  curY += 56;

  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 3)
    : (isGroq ? [] : ['Full-Stack AI Engineering', 'Senior Systems Architecture', 'Autonomous Agent Pipelines']);

  const roles = [
    { t: role, e: exp, l: loc, tag: 'OPEN ROLE' },
    ...reqList.map((item, idx) => ({
      t: item,
      e: '',
      l: '',
      tag: `CRITERION 0${idx + 1}`
    }))
  ];

  const cardW = roles.length === 1 ? maxW : Math.round((maxW - 20) / 2);
  const cardH = 130;

  roles.forEach((r, idx) => {
    const col = roles.length === 1 ? 0 : idx % 2;
    const row = roles.length === 1 ? 0 : Math.floor(idx / 2);
    const cx = padX + (col * (cardW + 20));
    const cy = curY + (row * (cardH + 18));

    drawWhiteTealCard({ ctx, x: cx, y: cy, w: cardW, h: cardH, radius: 16 });

    // Category Badge
    drawRoundRect(ctx, cx + 20, cy + 18, 120, 26, 6);
    ctx.fillStyle = idx === 0 ? TEAL_PRIMARY : (hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT);
    ctx.fill();
    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = idx === 0 ? '#FFFFFF' : (hasBg ? '#2DD4BF' : TEAL_PRIMARY);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.tag, cx + 80, cy + 31);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.font = '900 20px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(wrapText(ctx, String(r.t || ''), cardW - 140)[0] || String(r.t || ''), cx + 20, cy + 70);
    ctx.shadowBlur = 0;

    const metaStr = [r.e ? `Experience: ${r.e}` : '', r.l].filter(Boolean).join('  •  ');
    if (metaStr) {
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
      ctx.fillText(metaStr, cx + 20, cy + 96);
    }

    // Apply Button inside card (only if CTA/idx === 0 or non-Groq)
    if (!isGroq || idx === 0) {
      const btnText = (isGroq ? (post?.cta || 'APPLY') : 'APPLY ➔').slice(0, 14).toUpperCase();
      drawRoundRect(ctx, cx + cardW - 116, cy + 80, 100, 32, 16);
      ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT;
      ctx.fill();
      ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '800 11px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btnText, cx + cardW - 66, cy + 96);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
  });
  curY += (Math.ceil(roles.length / (roles.length === 1 ? 1 : 2)) * (cardH + 18)) + 30;

  // Legacy Why Join strip omitted in Groq mode unless supported
  if (!isGroq) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: 90, radius: 16 });

    const metrics = [
      { num: '4.9 ★', label: 'Glassdoor Rating' },
      { num: '100%', label: 'Equity Grants' },
      { num: 'Zero', label: 'Red Tape / Bureaucracy' }
    ];
    const metW = Math.round(maxW / 3);
    metrics.forEach((m, idx) => {
      const mx = padX + (idx * metW);
      ctx.font = '900 24px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.fillText(m.num, mx + metW / 2, curY + 40);

      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
      ctx.fillText(m.label, mx + metW / 2, curY + 66);
    });
  }
}

/**
 * HIRING-07: VIP Boarding Pass Ticket
 * Reference: Complete Airline Flight Ticket Architecture
 */
async function renderHiringBoardingPass({
  ctx, width, height, post, style, role, exp, loc, salary, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY + 8;
  const tW = width - (padX * 2);
  const tH = footerY - curY - 14;

  // 1. Boarding Pass Master Card Container - NO white box in image mode!
  if (!hasBg) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: tW, h: tH, radius: 20 });
  } else {
    drawRoundRect(ctx, padX, curY, tW, tH, 20);
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.40)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 2. Top Pass Header in Solid Teal
  drawRoundRect(ctx, padX, curY, tW, 58, 20);
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.fill();

  ctx.font = '900 20px "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText('✈️  CAREER BOARDING PASS — FIRST CLASS PRIORITY', padX + 24, curY + 36);

  ctx.font = '900 16px "Outfit", sans-serif';
  ctx.fillStyle = TEAL_BG_TINT;
  ctx.textAlign = 'right';
  ctx.fillText('FLIGHT: IT-2026  •  GATE 01', padX + tW - 24, curY + 36);
  ctx.textAlign = 'left';
  curY += 76;

  // 3. Airport Flight Route Banner (Origin ➔ Destination)
  drawRoundRect(ctx, padX + 20, curY, tW - 40, 52, 12);
  ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.35)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.22)' : TEAL_BORDER;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '900 16px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.fillText(loc ? `FROM: ${loc.toUpperCase()}` : 'FROM: GLOBAL TALENT', padX + 36, curY + 32);

  ctx.font = '900 18px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.fillText('✈️  ───────────────>', padX + tW / 2, curY + 32);

  ctx.font = '900 16px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'right';
  const destLabel = post?.brandName ? `TO: ${String(post.brandName).toUpperCase()}` : (post?.source === 'groq' ? 'TO: ENGINEERING TEAM' : 'TO: INFINITETECH AI CORE');
  ctx.fillText(destLabel, padX + tW - 36, curY + 32);
  ctx.textAlign = 'left';
  curY += 74;

  // 4. Passenger Name & Role Title
  ctx.font = '800 13px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
  ctx.fillText('PASSENGER / EXECUTIVE CANDIDATE:', padX + 24, curY);
  curY += 36;

  ctx.save();
  ctx.font = '900 40px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
    ctx.shadowBlur = 10;
  }
  wrapText(ctx, role.toUpperCase(), tW - 48).slice(0, 2).forEach(l => {
    ctx.fillText(l, padX + 24, curY);
    curY += 44;
  });
  ctx.restore();
  curY += 14;

  // 5. 4 Flight Specifications Cards (2x2 Grid)
  const specW = Math.round((tW - 48 - 16) / 2);
  const specH = 74;
  const flightSpecs = [
    role ? { k: 'TARGET ROLE', v: role } : null,
    exp ? { k: 'EXPERIENCE REQUIRED', v: exp } : null,
    loc ? { k: 'LOCATION / MODE', v: loc } : null,
    salary ? { k: 'COMPENSATION TIER', v: salary } : null
  ].filter(Boolean);

  flightSpecs.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = padX + 24 + (col * (specW + 16));
    const sy = curY + (row * (specH + 12));

    drawWhiteTealCard({ ctx, x: sx, y: sy, w: specW, h: specH, radius: 12 });

    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
    ctx.fillText(s.k, sx + 18, sy + 24);

    ctx.save();
    ctx.font = '900 16px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(s.v, sx + 18, sy + 50);
    ctx.restore();
  });
  curY += flightSpecs.length > 0 ? (Math.ceil(flightSpecs.length / 2) * (specH + 12)) + 18 : 14;

  // 6. Requirements Checklist Bullets
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Direct Architecture Ownership of Core AI',
      'Executive Medical & Wellness Coverage',
      'Mentorship & Leadership of 15+ Engineers',
      'Generous Equity Stock Grants & Bonuses'
    ]);
  const perks = reqList.map(r => `✓ ${String(r).replace(/^[✓•\-\*]\s*/, '').trim()}`);
  const perkCardW = Math.round((tW - 48 - 16) / 2);
  if (perks.length > 0) {
    perks.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = padX + 24 + (col * (perkCardW + 16));
      const py = curY + (row * 42);

      drawRoundRect(ctx, px, py, perkCardW, 36, 8);
      ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.35)' : TEAL_BG_TINT;
      ctx.fill();
      if (hasBg) {
        ctx.strokeStyle = 'rgba(20, 184, 166, 0.40)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.save();
      ctx.font = '800 12.5px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textBaseline = 'middle';
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 6;
      }
      const shortP = wrapText(ctx, p, perkCardW - 20)[0] || p;
      ctx.fillText(shortP, px + 14, py + 18);
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
    });
    curY += (Math.ceil(perks.length / 2) * 42) + 14;
  }

  // 7. Perforated Dotted Tear Line with Cutout Notches
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(padX + 24, curY);
  ctx.lineTo(width - padX - 24, curY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Perforated notch cutouts on edges
  ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.70)' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(padX, curY, 18, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + tW, curY, 18, Math.PI / 2, -Math.PI / 2);
  ctx.fill();

  curY += 28;

  // 8. Bottom Ticket Stub: Realistic Barcode + Status
  const barcodeW = Math.round(tW * 0.52);
  const barcodeH = 50;

  // Barcode graphics
  for (let b = 0; b < 44; b++) {
    const bx = padX + 24 + (b * 9);
    ctx.fillStyle = hasBg
      ? (b % 3 === 0 ? '#2DD4BF' : '#FFFFFF')
      : (b % 3 === 0 ? TEAL_DARK : TEAL_PRIMARY);
    ctx.fillRect(bx, curY, b % 2 === 0 ? 3 : 5, barcodeH);
  }

  ctx.font = '800 13px "Space Grotesk", monospace';
  ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
  ctx.fillText('#IT-2026-BOARDING-PASS-EXEC', padX + 24, curY + barcodeH + 20);

  // Right Side Status Capsule
  const statusX = padX + barcodeW + 36;
  const statusW = tW - barcodeW - 60;
  drawRoundRect(ctx, statusX, curY + 4, statusW, 64, 12);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.35)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '900 15px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.fillText('STATUS: CONFIRMED', statusX + statusW / 2, curY + 30);

  ctx.font = '800 12px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.fillText('BOARDING NOW: IMMEDIATE', statusX + statusW / 2, curY + 52);
  ctx.textAlign = 'left';
}

/**
 * HIRING-08: Remote First Global Nomad
 */
async function renderHiringGlobalNomad({
  ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  // Kicker pill
  drawRoundRect(ctx, padX, curY, 210, 36, 18);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '900 14px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌍  GLOBAL NOMAD ROLE', padX + 105, curY + 18);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  curY += 56;

  ctx.font = '900 56px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 10;
  }
  ctx.fillText('WORK FROM ANYWHERE ON EARTH', padX, curY);
  ctx.shadowBlur = 0;
  curY += 60;

  // Role Banner
  ctx.font = '900 36px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 8;
  }
  ctx.fillText(role.toUpperCase(), padX, curY);
  ctx.shadowBlur = 0;
  curY += 46;

  const metaLine08 = [
    exp ? `Experience: ${exp}` : '',
    salary ? `Compensation: ${salary}` : '',
    loc ? `Location: ${loc}` : ''
  ].filter(Boolean).join('  •  ');
  if (metaLine08) {
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
    ctx.fillText(metaLine08, padX, curY);
    curY += 40;
  } else {
    curY += 16;
  }

  // 3 Global Hub Cards (non-Groq only; in Groq mode skip static USD stipends)
  if (post?.source !== 'groq') {
    const hubs = [
      { h: '🌏 APAC Zone', t: 'Flexible Working Hours', sub: 'Local co-working stipend' },
      { h: '🌍 EMEA Zone', t: 'Asynchronous Workflow', sub: 'Zero mandatory daily calls' },
      { h: '🌎 Americas Zone', t: 'Hardware & Desk Setup', sub: '$3,000 yearly tech budget' }
    ];

    const hubW = Math.round((maxW - 24) / 3);
    hubs.forEach((hub, idx) => {
      const hx = padX + (idx * (hubW + 12));
      drawWhiteTealCard({ ctx, x: hx, y: curY, w: hubW, h: 104, radius: 14 });

      ctx.font = '900 18px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
        ctx.shadowBlur = 6;
      }
      ctx.fillText(hub.h, hx + 18, curY + 32);
      ctx.shadowBlur = 0;

      ctx.font = '800 14px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.fillText(hub.t, hx + 18, curY + 60);

      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
      ctx.fillText(hub.sub, hx + 18, curY + 84);
    });
    curY += 128;
  }

  // 4 Remote Requirements Badges (2x2 grid)
  const perkW = Math.round((maxW - 16) / 2);
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Annual Global All-Hands Company Retreat',
      'Comprehensive Global Health & Dental Coverage',
      'Parental Leave & Unlimited Paid Time Off',
      'Competitive US-Benchmarked Equity Stock'
    ]);
  const perks = reqList.map(r => `✓ ${String(r).replace(/^[✓•\-\*]\s*/, '').trim()}`);

  if (perks.length > 0) {
    perks.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = padX + (col * (perkW + 16));
      const py = curY + (row * 44);

      drawRoundRect(ctx, px, py, perkW, 36, 10);
      ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT;
      ctx.fill();
      ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_BORDER;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '800 12.5px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textBaseline = 'middle';
      const shortP = wrapText(ctx, p, perkW - 24)[0] || p;
      ctx.fillText(shortP, px + 14, py + 18);
      ctx.textBaseline = 'alphabetic';
    });
    curY += (Math.ceil(perks.length / 2) * 44) + 14;
  }

  // Tech Stack Row
  drawTechStackPillsRow(ctx, padX, curY, maxW, 50, techStack);
}

/**
 * HIRING-09: Developer Terminal IDE
 */
async function renderHiringTerminalIDE({
  ctx, width, height, post, style, role, exp, loc, salary, techStack, requirements, padX, contentTopY, footerY, isLandscape
}) {
  let curY = contentTopY;
  const termW = width - (padX * 2);
  const termH = footerY - curY - 16;

  // Terminal window container
  drawRoundRect(ctx, padX, curY, termW, termH, 16);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Traffic lights
  ctx.beginPath();
  ctx.arc(padX + 24, curY + 24, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#EF4444';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + 46, curY + 24, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + 68, curY + 24, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#22C55E';
  ctx.fill();

  ctx.font = '600 13px "Space Grotesk", monospace';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'right';
  ctx.fillText('bash — infinitetech-careers.sh — 80x24', padX + termW - 24, curY + 28);
  ctx.textAlign = 'left';

  curY += 66;

  ctx.font = '700 20px "Space Grotesk", monospace';
  ctx.fillStyle = '#2DD4BF';
  ctx.fillText('visitor@infinitetech:~$ ./search-open-roles.sh --level="Principal"', padX + 28, curY);
  curY += 36;

  ctx.fillStyle = '#38BDF8';
  ctx.fillText('[✓] 1 HIGH-PRIORITY OPENING FOUND:', padX + 28, curY);
  curY += 34;

  ctx.fillStyle = '#94A3B8';
  ctx.fillText('const highImpactRole = {', padX + 28, curY);
  curY += 32;

  const codeLines = [
    role ? { k: 'title', v: `"${role}"` } : null,
    exp ? { k: 'experience', v: `"${exp}"` } : null,
    loc ? { k: 'workMode', v: `"${loc}"` } : null,
    salary ? { k: 'compensation', v: `"${salary}"` } : null,
    techStack.length > 0 ? { k: 'techStack', v: `[${techStack.map(t => `"${t}"`).join(', ')}]` } : null,
    post?.source !== 'groq' ? { k: 'fastTrackInterview', v: 'true' } : null
  ].filter(Boolean);

  codeLines.forEach(l => {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(`  ${l.k}: `, padX + 48, curY);
    const kwW = ctx.measureText(`  ${l.k}: `).width;
    ctx.fillStyle = '#FDE047';
    ctx.fillText(l.v, padX + 48 + kwW, curY);
    curY += 30;
  });

  ctx.fillStyle = '#94A3B8';
  ctx.fillText('};', padX + 28, curY);
  curY += 40;

  // 3 Terminal Requirements Badges
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Top-Spec Apple M3 Max / Linux Hardware',
      'Fast 48h Hiring Decision Turnaround',
      'Direct Architecture Ownership & Equity'
    ]);
  const termPerks = reqList.map(r => `✓ ${String(r).replace(/^[✓•\-\*]\s*/, '').trim()}`);

  termPerks.forEach(tp => {
    drawRoundRect(ctx, padX + 28, curY, termW - 56, 36, 8);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 14px "Space Grotesk", monospace';
    ctx.fillStyle = '#34D399';
    ctx.textBaseline = 'middle';
    ctx.fillText(tp, padX + 44, curY + 18);
    ctx.textBaseline = 'alphabetic';
    curY += 44;
  });
  curY += 12;

  ctx.font = '700 20px "Space Grotesk", monospace';
  ctx.fillStyle = '#2DD4BF';
  ctx.fillText('>>> READY TO EXECUTE? Connect below to schedule screening ▋', padX + 28, curY);
}

/**
 * HIRING-10: Executive Leadership & Sales Spotlight
 */
async function renderHiringExecutiveLeadership({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, requirements, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  // Laurel / Executive Pill
  drawRoundRect(ctx, padX, curY, 280, 42, 21);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.font = '900 17px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👑  EXECUTIVE LEADERSHIP', padX + 140, curY + 21);
  curY += 64;

  // Massive Headline
  ctx.font = '900 68px "Outfit", "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 10;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('WE ARE SEEKING', padX, curY);
  ctx.shadowBlur = 0;
  curY += 72;

  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  wrapText(ctx, role.toUpperCase(), maxW).slice(0, 2).forEach(l => {
    ctx.fillText(l, padX, curY);
    curY += 74;
  });
  curY += 16;

  // Dynamic Executive Requirement Cards (Incorporates user checklist criteria)
  const isGroq10 = post?.source === 'groq';
  const reqList = (Array.isArray(requirements) && requirements.length > 0)
    ? requirements.slice(0, 4)
    : (isGroq10 ? [] : [
      'Drive cross-functional team scale & high-velocity output.',
      `${exp} proven excellence in engineering or sales leadership.`,
      `${loc} with executive travel & equity incentives.`,
      `${salary || 'Competitive compensation'} + generous equity & leadership bonus.`
    ]);

  const reqs = isGroq10
    ? [
        ...reqList.map((r, i) => ({ title: `Key Requirement 0${i + 1}`, val: String(r).replace(/^[✓•\-\*]\s*/, '') })),
        ...(exp ? [{ title: 'Experience', val: exp }] : []),
        ...(loc ? [{ title: 'Location', val: loc }] : []),
        ...(salary ? [{ title: 'Compensation', val: salary }] : [])
      ].slice(0, 4)
    : [
        { title: 'Executive Scope', val: String(reqList[0] || 'Drive cross-functional team scale & high-velocity output.').replace(/^[✓•\-\*]\s*/, '') },
        { title: 'Track Record', val: String(reqList[1] || `${exp} proven excellence in leadership.`).replace(/^[✓•\-\*]\s*/, '') },
        { title: 'Location & Mode', val: String(reqList[2] || `${loc} with flexible leadership autonomy.`).replace(/^[✓•\-\*]\s*/, '') },
        { title: 'Target Compensation', val: String(reqList[3] || `${salary} + generous equity grants.`).replace(/^[✓•\-\*]\s*/, '') }
      ];

  const cardW = Math.round((maxW - 20) / 2);
  const cardH = 92;

  if (reqs.length > 0) {
    reqs.forEach((r, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = padX + (col * (cardW + 20));
      const cy = curY + (row * (cardH + 16));

      drawWhiteTealCard({ ctx, x: cx, y: cy, w: cardW, h: cardH, radius: 14 });

      ctx.font = '900 20px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.fillText(r.title, cx + 20, cy + 20);

      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
        ctx.shadowBlur = 6;
      }
      let dy = cy + 48;
      wrapText(ctx, r.val, cardW - 40).slice(0, 2).forEach(l => {
        ctx.fillText(l, cx + 20, dy);
        dy += 22;
      });
      ctx.shadowBlur = 0;
    });
    curY += (Math.ceil(reqs.length / 2) * (cardH + 16)) + 20;
  }

  // Bottom Executive Perks Strip (non-Groq only)
  if (!isGroq10) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: 76, radius: 14 });

    const execPerks = ['Board of Directors Advisory', 'Uncapped Leadership Equity', 'Global Executive Relocation'];
    const epW = Math.round(maxW / 3);
    execPerks.forEach((ep, idx) => {
      const epx = padX + (idx * epW);
      ctx.font = '800 15px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ep, epx + epW / 2, curY + 38);
    });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}

/**
 * HIRING-11: Scallop Cloud Wave Split
 * Wireframe: Top-left corner partitioned by scalloped / cloud wavy curve ("hiring which role"),
 * right and bottom area for comprehensive specifications & requirements ("hiring detail").
 */
async function renderHiringScallopCloud({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const maxW = width - padX * 2;
  const availH = footerY - contentTopY;

  // 1. Draw Top-Left Scallop Cloud Chamber
  const cloudW = Math.round(width * (isLandscape ? 0.44 : 0.48));
  const cloudH = Math.round(availH * (isLandscape ? 0.72 : 0.58));
  const cloudBottomY = contentTopY + cloudH;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(padX - 8, contentTopY - 10);
  ctx.lineTo(padX + cloudW, contentTopY - 10);

  // Scalloped organic cloud boundary
  const p1x = padX + cloudW;
  const p1y = contentTopY - 10;
  const p2x = padX + cloudW * 0.90;
  const p2y = contentTopY + cloudH * 0.28;
  const p3x = padX + cloudW * 0.70;
  const p3y = contentTopY + cloudH * 0.62;
  const p4x = padX + cloudW * 0.35;
  const p4y = cloudBottomY;
  const p5x = padX - 8;
  const p5y = cloudBottomY;

  ctx.bezierCurveTo(p1x + 15, contentTopY + cloudH * 0.12, p2x + 20, p2y - 20, p2x, p2y);
  ctx.bezierCurveTo(p2x - 10, p2y + 40, p3x + 30, p3y - 15, p3x, p3y);
  ctx.bezierCurveTo(p3x - 20, p3y + 40, p4x + 30, p4y + 10, p4x, p4y);
  ctx.lineTo(p5x, p5y);
  ctx.closePath();

  // Background of Cloud Chamber
  const cloudGrad = ctx.createLinearGradient(padX, contentTopY, padX + cloudW, cloudBottomY);
  if (hasBg) {
    cloudGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
    cloudGrad.addColorStop(1, 'rgba(15, 23, 42, 0.70)');
  } else {
    cloudGrad.addColorStop(0, '#FFFFFF');
    cloudGrad.addColorStop(0.5, '#F0FDFA');
    cloudGrad.addColorStop(1, '#CCFBF1');
  }
  ctx.fillStyle = cloudGrad;
  ctx.fill();

  // Scalloped Border
  ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.75)' : 'rgba(0, 128, 128, 0.40)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Clip optional topic image inside the cloud chamber
  if (topicImg && topicImg.width) {
    ctx.save();
    ctx.clip();
    const imgScale = Math.max(cloudW / topicImg.width, cloudH / topicImg.height);
    const iw = topicImg.width * imgScale;
    const ih = topicImg.height * imgScale;
    ctx.globalAlpha = hasBg ? 0.18 : 0.14;
    ctx.drawImage(topicImg, padX + (cloudW - iw) / 2, contentTopY + (cloudH - ih) / 2, iw, ih);
    ctx.restore();
  }
  ctx.restore();

  // 2. Content inside Top-Left Scallop ("hiring which role")
  let roleCurY = contentTopY + 16;
  const roleBoxW = cloudW - 32;

  // Hiring Kicker Pill
  ctx.save();
  const kickerH = 28;
  const kickerW = Math.min(180, roleBoxW);
  drawRoundRect(ctx, padX + 12, roleCurY, kickerW, kickerH, 8);
  ctx.fillStyle = hasBg ? 'rgba(45, 212, 191, 0.22)' : 'rgba(0, 128, 128, 0.12)';
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawBriefcaseIcon(ctx, padX + 26, roleCurY + 14, 14, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

  ctx.font = '800 11.5px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WE ARE HIRING', padX + 40, roleCurY + 14);
  ctx.restore();
  roleCurY += kickerH + 16;

  // Job Role Title
  ctx.save();
  ctx.font = `900 ${isLandscape ? 30 : 36}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 8;
  }
  const roleLines = wrapText(ctx, role, roleBoxW).slice(0, 3);
  roleLines.forEach((line) => {
    ctx.fillText(line, padX + 12, roleCurY + (isLandscape ? 28 : 34));
    roleCurY += (isLandscape ? 34 : 40);
  });
  ctx.restore();
  roleCurY += 12;

  // Level & Work Mode Pills inside scallop
  const subPills = [exp, employmentType].filter(Boolean);
  let subPx = padX + 12;
  subPills.forEach((p) => {
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    const pw = ctx.measureText(p).width + 20;
    drawRoundRect(ctx, subPx, roleCurY, pw, 26, 6);
    ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.15)' : 'rgba(15, 23, 42, 0.06)';
    ctx.fill();
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_MUTED;
    ctx.textBaseline = 'middle';
    ctx.fillText(p, subPx + 10, roleCurY + 13);
    subPx += pw + 8;
  });

  // 3. Right & Bottom Content ("hiring detail")
  // Upper-Right Detail: 2 Specification Cards + Role Tagline
  const rightStartX = padX + cloudW + (isLandscape ? 20 : 24);
  const rightW = width - rightStartX - padX;

  let rCurY = contentTopY + 10;
  // Role Tagline / Mission
  if (post?.tagline) {
    ctx.save();
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_MUTED;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tagLines = wrapText(ctx, post.tagline, rightW).slice(0, 2);
    tagLines.forEach((tl) => {
      ctx.fillText(tl, rightStartX, rCurY);
      rCurY += 20;
    });
    ctx.restore();
    rCurY += 14;
  }

  // Right-side 2 Spec Cards (Salary & Location)
  const topSpecCards = [
    salary ? { label: 'COMPENSATION', val: salary, icon: 'zap' } : null,
    loc ? { label: 'WORK LOCATION', val: loc, icon: 'target' } : null
  ].filter(Boolean);
  const topCardH = isLandscape ? 68 : 76;
  topSpecCards.forEach((sc, idx) => {
    const cy = rCurY + (idx * (topCardH + 10));
    drawWhiteTealCard({ ctx, x: rightStartX, y: cy, w: rightW, h: topCardH, radius: 12, hasBg });

    // Icon
    const icx = rightStartX + 20;
    const icy = cy + topCardH / 2;
    if (sc.icon === 'zap') drawZapIcon(ctx, icx, icy, 16, TEAL_PRIMARY);
    else drawTargetIcon(ctx, icx, icy, 16, TEAL_PRIMARY);

    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(sc.label, rightStartX + 42, cy + 14);

    ctx.font = '800 14.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.fillText(sc.val, rightStartX + 42, cy + 34);
  });

  // 4. Lower Span Area: Key Requirements Checklist + Tech Stack + Perks
  const bottomStartY = Math.max(cloudBottomY + 16, rCurY + (topSpecCards.length * (topCardH + 10)) + 16);
  let bCurY = bottomStartY;
  const fullW = width - padX * 2;

  // Requirements Card (Dynamic all 6 items supported)
  const reqList = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements.slice(0, 6)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Solid knowledge of modern technologies and frameworks.',
      'Build scalable and high-performance applications.',
      'Work collaboratively in a cross-functional team.'
    ]);

  const reqCardH = Math.max(120, Math.min(200, footerY - bCurY - (isLandscape ? 70 : 86)));
  if (reqCardH > 60 && reqList.length > 0) {
    drawWhiteTealCard({ ctx, x: padX, y: bCurY, w: fullW, h: reqCardH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('KEY ROLE RESPONSIBILITIES & CRITERIA', padX + 16, bCurY + 12);

    const itemLineH = Math.min(26, Math.max(20, Math.floor((reqCardH - 36) / Math.max(1, reqList.length))));
    reqList.forEach((req, idx) => {
      const iy = bCurY + 32 + (idx * itemLineH);
      if (iy + 14 < bCurY + reqCardH) {
        drawCheckmarkIcon(ctx, padX + 24, iy + 6, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
        ctx.font = `${reqList.length > 4 ? '600 12px' : '600 13px'} "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.textBaseline = 'middle';
        const cleanReq = String(req).replace(/^[✓•\-\*]\s*/, '').trim();
        const shortReq = wrapText(ctx, cleanReq, fullW - 54)[0] || cleanReq;
        ctx.fillText(shortReq, padX + 38, iy + 6);
      }
    });

    bCurY += reqCardH + 12;
  }

  // 5. Tech Stack Pills Row
  if (footerY - bCurY > 40) {
    drawTechStackPillsRow(ctx, padX, bCurY, fullW, 38, techStack);
  }
}

/**
 * HIRING-12: Diagonal S-Curve Stream
 * Wireframe: Flowing diagonal S-curve dividing upper-right hiring role chamber from lower-left hiring detail.
 */
async function renderHiringDiagonalSCurve({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const maxW = width - padX * 2;
  const availH = footerY - contentTopY;

  // 1. Draw Flowing S-Curve Ribbon Division
  const sx1 = Math.round(width * 0.22);
  const sy1 = contentTopY - 10;
  const sx2 = Math.round(width * 0.82);
  const sy2 = footerY + 10;

  ctx.save();
  // Draw Upper-Right Chamber Polygon
  ctx.beginPath();
  ctx.moveTo(sx1, sy1);
  ctx.lineTo(width + 10, sy1);
  ctx.lineTo(width + 10, sy2);
  ctx.lineTo(sx2, sy2);
  // S-Curve back to top
  ctx.bezierCurveTo(
    width * 0.72, contentTopY + availH * 0.74,
    width * 0.46, contentTopY + availH * 0.50,
    width * 0.24, contentTopY + availH * 0.26
  );
  ctx.closePath();

  const upperGrad = ctx.createLinearGradient(sx1, sy1, width, sy2);
  if (hasBg) {
    upperGrad.addColorStop(0, 'rgba(15, 23, 42, 0.75)');
    upperGrad.addColorStop(1, 'rgba(0, 128, 128, 0.35)');
  } else {
    upperGrad.addColorStop(0, '#FFFFFF');
    upperGrad.addColorStop(0.5, '#F0FDFA');
    upperGrad.addColorStop(1, '#CCFBF1');
  }
  ctx.fillStyle = upperGrad;
  ctx.fill();

  // Draw glowing S-curve divider stroke
  ctx.beginPath();
  ctx.moveTo(sx1, sy1);
  ctx.bezierCurveTo(
    width * 0.24, contentTopY + availH * 0.26,
    width * 0.46, contentTopY + availH * 0.50,
    width * 0.72, contentTopY + availH * 0.74
  );
  ctx.lineTo(sx2, sy2);
  ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.85)' : TEAL_PRIMARY;
  ctx.lineWidth = 3;
  ctx.shadowColor = hasBg ? 'rgba(45, 212, 191, 0.60)' : 'rgba(0, 128, 128, 0.30)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // 2. Upper-Right Chamber Content ("hiring role")
  const roleStartX = Math.round(width * (isLandscape ? 0.42 : 0.46));
  const roleW = width - roleStartX - padX;
  let roleY = contentTopY + 18;

  // Kicker pill
  ctx.save();
  ctx.font = '800 12px "Outfit", sans-serif';
  const roleBadgeW = Math.min(200, roleW);
  drawRoundRect(ctx, roleStartX, roleY, roleBadgeW, 28, 8);
  ctx.fillStyle = hasBg ? 'rgba(45, 212, 191, 0.20)' : 'rgba(0, 128, 128, 0.10)';
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡ IMMEDIATE RECRUITMENT', roleStartX + roleBadgeW / 2, roleY + 14);
  ctx.restore();
  roleY += 42;

  // Script "we are" + Massive "HIRING"
  ctx.save();
  ctx.font = '700 38px "Caveat", cursive';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'left';
  ctx.fillText('we are', roleStartX, roleY);
  roleY += 36;

  ctx.font = `900 ${isLandscape ? 58 : 68}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
  ctx.shadowColor = hasBg ? 'rgba(0, 0, 0, 0.95)' : 'rgba(0, 128, 128, 0.30)';
  ctx.shadowBlur = 14;
  ctx.fillText('HIRING', roleStartX, roleY);
  ctx.restore();
  roleY += (isLandscape ? 62 : 74);

  // Role title
  ctx.save();
  ctx.font = `900 ${isLandscape ? 28 : 34}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'left';
  const rLines = wrapText(ctx, role, roleW).slice(0, 2);
  rLines.forEach((l) => {
    ctx.fillText(l, roleStartX, roleY);
    roleY += (isLandscape ? 34 : 40);
  });
  ctx.restore();

  // 3. Lower-Left Chamber Content ("h detail")
  const leftW = Math.round(width * (isLandscape ? 0.38 : 0.42));
  let dCurY = contentTopY + 14;

  // 4 Specs Table (Stacked in clean cards - only supplied fields)
  const specs = [
    qualification ? { label: 'QUALIFICATION', val: qualification } : null,
    exp ? { label: 'EXPERIENCE', val: exp } : null,
    loc ? { label: 'LOCATION', val: loc } : null,
    salary ? { label: 'COMPENSATION', val: salary } : null
  ].filter(Boolean);

  const cardH = isLandscape ? 58 : 66;
  specs.forEach((s) => {
    drawWhiteTealCard({ ctx, x: padX, y: dCurY, w: leftW, h: cardH, radius: 10, hasBg });

    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(s.label, padX + 16, dCurY + 12);

    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.fillText(s.val, padX + 16, dCurY + 32);

    dCurY += cardH + 10;
  });

  // Requirements / What You'll Work On (Dynamic all 6 items supported)
  dCurY += 6;
  const reqList12 = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements.slice(0, 6)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints.slice(0, 6)
    : (post?.source === 'groq' ? [] : ['Proven track record in high-impact engineering', 'Clear communicator with high autonomy', 'Passion for AI velocity']);

  const reqH = Math.max(120, Math.min(200, footerY - dCurY - 46));
  if (reqH > 60 && reqList12.length > 0) {
    drawWhiteTealCard({ ctx, x: padX, y: dCurY, w: maxW, h: reqH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('CRITICAL REQUIREMENTS & EXPECTATIONS', padX + 18, dCurY + 12);

    const lineH12 = Math.min(26, Math.max(20, Math.floor((reqH - 36) / Math.max(1, reqList12.length))));
    reqList12.forEach((p, pIdx) => {
      const py = dCurY + 32 + (pIdx * lineH12);
      if (py + 14 < dCurY + reqH) {
        drawCheckmarkIcon(ctx, padX + 26, py + 4, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
        ctx.font = `${reqList12.length > 4 ? '600 12px' : '600 13px'} "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.textBaseline = 'middle';
        const cleanPt = String(p).replace(/^[✓•\-\*]\s*/, '').trim();
        const shortPt = wrapText(ctx, cleanPt, maxW - 60)[0] || cleanPt;
        ctx.fillText(shortPt, padX + 42, py + 4);
      }
    });

    dCurY += reqH + 12;
  }

  // Tech stack pills row
  if (footerY - dCurY > 38) {
    drawTechStackPillsRow(ctx, padX, dCurY, maxW, 36, techStack);
  }
}

/**
 * HIRING-13: Mountain Canopy Summit
 * Wireframe: Chevron mountain peak / canopy curve dividing upper summit hiring role from lower structured hiring detail.
 */
async function renderHiringMountainCanopy({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const maxW = width - padX * 2;
  const availH = footerY - contentTopY;

  // 1. Draw Mountain Peak / Canopy Ridge
  const peakX = width * 0.50;
  const peakY = contentTopY + Math.round(availH * (isLandscape ? 0.36 : 0.30));
  const leftRidgeY = contentTopY + Math.round(availH * (isLandscape ? 0.54 : 0.48));
  const rightRidgeY = contentTopY + Math.round(availH * (isLandscape ? 0.58 : 0.52));

  ctx.save();
  // Draw Canopy Background under the mountain
  ctx.beginPath();
  ctx.moveTo(padX - 10, leftRidgeY);
  ctx.quadraticCurveTo(width * 0.28, peakY + 10, peakX, peakY);
  ctx.quadraticCurveTo(width * 0.72, peakY + 10, width - padX + 10, rightRidgeY);
  ctx.lineTo(width - padX + 10, footerY + 10);
  ctx.lineTo(padX - 10, footerY + 10);
  ctx.closePath();

  const canopyGrad = ctx.createLinearGradient(peakX, peakY, peakX, footerY);
  if (hasBg) {
    canopyGrad.addColorStop(0, 'rgba(15, 23, 42, 0.90)');
    canopyGrad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
  } else {
    canopyGrad.addColorStop(0, '#FFFFFF');
    canopyGrad.addColorStop(0.3, '#F0FDFA');
    canopyGrad.addColorStop(1, '#CCFBF1');
  }
  ctx.fillStyle = canopyGrad;
  ctx.fill();

  // Mountain Ridge Stroke
  ctx.beginPath();
  ctx.moveTo(padX - 10, leftRidgeY);
  ctx.quadraticCurveTo(width * 0.28, peakY + 10, peakX, peakY);
  ctx.quadraticCurveTo(width * 0.72, peakY + 10, width - padX + 10, rightRidgeY);
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 3.5;
  ctx.shadowColor = hasBg ? 'rgba(45, 212, 191, 0.80)' : 'rgba(0, 128, 128, 0.40)';
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.restore();

  // 2. Summit Section Above Ridge ("hiring role")
  let sCurY = contentTopY + 12;

  // Header Pill
  ctx.save();
  const summitBadgeW = 220;
  const sbx = (width - summitBadgeW) / 2;
  drawRoundRect(ctx, sbx, sCurY, summitBadgeW, 28, 8);
  ctx.fillStyle = hasBg ? 'rgba(45, 212, 191, 0.22)' : 'rgba(0, 128, 128, 0.12)';
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '800 12px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌟 CAREER LAUNCHPAD // 2026', width / 2, sCurY + 14);
  ctx.restore();
  sCurY += 40;

  // Headline: Job Role Title
  ctx.save();
  ctx.font = `900 ${isLandscape ? 34 : 42}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 10;
  }
  const roleLines = wrapText(ctx, role, maxW - 40).slice(0, 2);
  roleLines.forEach((l) => {
    ctx.fillText(l, width / 2, sCurY);
    sCurY += (isLandscape ? 38 : 46);
  });
  ctx.restore();

  // Quick Highlights Row under title
  const topPills = [exp, loc, salary].filter(Boolean);
  if (topPills.length > 0) {
    const tpW = Math.round((maxW - (15 * (topPills.length - 1))) / topPills.length);
    topPills.forEach((p, idx) => {
      const px = padX + (idx * (tpW + 15));
      drawRoundRect(ctx, px, sCurY + 6, tpW, 30, 8);
      ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.05)';
      ctx.fill();
      ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 128, 128, 0.20)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p, px + tpW / 2, sCurY + 21);
    });
  }

  // 3. Lower Canopy Section Below Ridge ("h d" - hiring detail)
  const canopyStartY = peakY + 44;
  let cCurY = canopyStartY;

  const deliverables = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements.slice(0, 6)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Architect resilient production cloud systems',
      'Automate CI/CD pipelines with sub-second feedback',
      'Empower team through mentorship & design reviews',
      'Optimize latency & infrastructure cost efficiency'
    ]);

  const rightSpecs = [
    qualification ? { label: 'Qualification', val: qualification } : null,
    employmentType ? { label: 'Employment', val: employmentType } : null,
    salary ? { label: 'Package', val: salary } : null
  ].filter(Boolean);

  // 2-Column Grid: Left (Responsibilities/Tagline) & Right (Specs)
  const colGap = 16;
  const hasRightSpecs = rightSpecs.length > 0;
  const colW = hasRightSpecs ? Math.round((maxW - colGap) / 2) : maxW;
  const leftColX = padX;
  const rightColX = padX + colW + colGap;

  const colCardH = Math.min(230, footerY - cCurY - 48);

  if (deliverables.length > 0 || post?.tagline) {
    drawWhiteTealCard({ ctx, x: leftColX, y: cCurY, w: colW, h: colCardH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(deliverables.length > 0 ? 'CORE RESPONSIBILITIES & DELIVERABLES' : 'ROLE OVERVIEW', leftColX + 18, cCurY + 16);

    if (deliverables.length > 0) {
      const dGap13 = Math.min(32, Math.max(22, Math.floor((colCardH - 46) / Math.max(1, deliverables.length))));
      deliverables.forEach((d, idx) => {
        const dy = cCurY + 40 + (idx * dGap13);
        if (dy + 16 < cCurY + colCardH) {
          drawCheckmarkIcon(ctx, leftColX + 26, dy + 6, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
          ctx.font = `${deliverables.length > 4 ? '600 12px' : '600 13px'} "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
          ctx.textBaseline = 'middle';
          const cleanD = String(d).replace(/^[✓•\-\*]\s*/, '').trim();
          const wrapD = wrapText(ctx, cleanD, colW - 54)[0] || cleanD;
          ctx.fillText(wrapD, leftColX + 42, dy + 6);
        }
      });
    } else if (post?.tagline) {
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      let tY = cCurY + 44;
      wrapText(ctx, post.tagline, colW - 36).slice(0, 4).forEach(line => {
        ctx.fillText(line, leftColX + 18, tY);
        tY += 24;
      });
    }
  }

  // Right Column: Specifications & Perks (only if specs exist)
  if (hasRightSpecs) {
    drawWhiteTealCard({ ctx, x: rightColX, y: cCurY, w: colW, h: colCardH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('ROLE SPECIFICATIONS', rightColX + 18, cCurY + 16);

    rightSpecs.forEach((rs, idx) => {
      const rsy = cCurY + 44 + (idx * 36);
      if (rsy + 20 < cCurY + colCardH) {
        ctx.font = '700 11.5px "Outfit", sans-serif';
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEXT_MUTED;
        ctx.textBaseline = 'top';
        ctx.fillText(rs.label.toUpperCase(), rightColX + 20, rsy);

        ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.fillText(rs.val, rightColX + 20, rsy + 16);
      }
    });
  }

  // Bottom Tech Stack row
  cCurY += colCardH + 12;
  if (footerY - cCurY > 36) {
    drawTechStackPillsRow(ctx, padX, cCurY, maxW, 36, techStack);
  }
}

/**
 * HIRING-14: Upward Dynamic Arc Slash
 * Wireframe: Sweeping upward parabolic arc slash from bottom-left to top-right separating prominent role hero from detailed specifications.
 */
async function renderHiringUpwardArc({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const maxW = width - padX * 2;
  const availH = footerY - contentTopY;

  // 1. Draw Sweeping Upward Arc Divider
  const arcStartX = padX - 10;
  const arcStartY = footerY + 10;
  const arcEndX = Math.round(width * (isLandscape ? 0.38 : 0.44));
  const arcEndY = contentTopY - 10;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(arcStartX, arcEndY);
  ctx.lineTo(arcEndX, arcEndY);
  // Upward parabolic arc
  ctx.quadraticCurveTo(width * 0.16, contentTopY + availH * 0.45, arcStartX, arcStartY);
  ctx.closePath();

  const arcGrad = ctx.createLinearGradient(padX, contentTopY, arcEndX, arcStartY);
  if (hasBg) {
    arcGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
    arcGrad.addColorStop(1, 'rgba(0, 128, 128, 0.45)');
  } else {
    arcGrad.addColorStop(0, '#FFFFFF');
    arcGrad.addColorStop(0.5, '#F0FDFA');
    arcGrad.addColorStop(1, '#CCFBF1');
  }
  ctx.fillStyle = arcGrad;
  ctx.fill();

  // Glowing arc curve
  ctx.beginPath();
  ctx.moveTo(arcEndX, arcEndY);
  ctx.quadraticCurveTo(width * 0.16, contentTopY + availH * 0.45, arcStartX, arcStartY);
  ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.90)' : TEAL_PRIMARY;
  ctx.lineWidth = 3.5;
  ctx.shadowColor = hasBg ? 'rgba(45, 212, 191, 0.70)' : 'rgba(0, 128, 128, 0.35)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // 2. Left Arc Chamber Content ("hiring R" - hiring Role)
  const leftW = Math.round(width * (isLandscape ? 0.34 : 0.38));
  let lCurY = contentTopY + 16;

  // Kicker pill
  ctx.save();
  const arcBadgeW = Math.min(180, leftW - 20);
  drawRoundRect(ctx, padX + 8, lCurY, arcBadgeW, 28, 8);
  ctx.fillStyle = hasBg ? 'rgba(45, 212, 191, 0.20)' : 'rgba(0, 128, 128, 0.10)';
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '800 11.5px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WE ARE HIRING', padX + 8 + arcBadgeW / 2, lCurY + 14);
  ctx.restore();
  lCurY += 42;

  // Big Role Headline
  ctx.save();
  ctx.font = `900 ${isLandscape ? 28 : 34}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 8;
  }
  const rLines = wrapText(ctx, role, leftW - 24).slice(0, 3);
  rLines.forEach((l) => {
    ctx.fillText(l, padX + 8, lCurY + (isLandscape ? 26 : 32));
    lCurY += (isLandscape ? 32 : 38);
  });
  ctx.restore();
  lCurY += 12;

  // Role Meta Badges inside Arc Chamber
  const leftPills = [exp, employmentType, salary].filter(Boolean);
  leftPills.forEach((p) => {
    drawRoundRect(ctx, padX + 8, lCurY, leftW - 30, 30, 8);
    ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.05)';
    ctx.fill();
    ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 128, 128, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(p, padX + 20, lCurY + 15);
    lCurY += 38;
  });

  // 3. Right Expansive Chamber Content ("h d" - hiring detail)
  const rightStartX = padX + leftW + (isLandscape ? 24 : 30);
  const rightW = width - rightStartX - padX;
  let rCurY = contentTopY + 12;

  // Tagline
  if (post?.tagline) {
    ctx.save();
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_MUTED;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tagLines = wrapText(ctx, post.tagline, rightW).slice(0, 2);
    tagLines.forEach((tl) => {
      ctx.fillText(tl, rightStartX, rCurY);
      rCurY += 20;
    });
    ctx.restore();
    rCurY += 12;
  }

  // Spec Cards (Qualification & Location - only supplied)
  const specH = isLandscape ? 64 : 70;
  const specCards = [
    qualification ? { label: 'QUALIFICATION', val: qualification } : null,
    loc ? { label: 'WORK LOCATION', val: loc } : null
  ].filter(Boolean);

  if (specCards.length > 0) {
    const specPairW = specCards.length === 1 ? rightW : Math.round((rightW - 12) / 2);
    specCards.forEach((sc, idx) => {
      const scx = rightStartX + (idx * (specPairW + 12));
      drawWhiteTealCard({ ctx, x: scx, y: rCurY, w: specPairW, h: specH, radius: 12, hasBg });

      ctx.font = '800 11px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(sc.label, scx + 16, rCurY + 12);

      ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      ctx.fillText(sc.val, scx + 16, rCurY + 32);
    });
    rCurY += specH + 14;
  }

  // Candidate Requirements Box
  const pts = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements.slice(0, 6)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Proven expertise in architecting robust software systems',
      'Demonstrated fluency in core frameworks and vector tools',
      'High-velocity problem solver with extreme ownership'
    ]);

  const reqCardH = Math.min(150, footerY - rCurY - 48);
  if (reqCardH > 80 && pts.length > 0) {
    drawWhiteTealCard({ ctx, x: rightStartX, y: rCurY, w: rightW, h: reqCardH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('CORE QUALIFICATIONS & EXPERIENCE', rightStartX + 18, rCurY + 14);

    const ptGap14 = Math.min(26, Math.max(19, Math.floor((reqCardH - 42) / Math.max(1, pts.length))));
    pts.forEach((pt, idx) => {
      const py = rCurY + 36 + (idx * ptGap14);
      if (py + 14 < rCurY + reqCardH) {
        drawCheckmarkIcon(ctx, rightStartX + 26, py + 4, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
        ctx.font = `${pts.length > 4 ? '600 11.5px' : '600 13px'} "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.textBaseline = 'middle';
        const cleanPt = String(pt).replace(/^[✓•\-\*]\s*/, '').trim();
        const shortPt = wrapText(ctx, cleanPt, rightW - 54)[0] || cleanPt;
        ctx.fillText(shortPt, rightStartX + 42, py + 4);
      }
    });

    rCurY += reqCardH + 12;
  }

  // Tech stack pills row
  if (footerY - rCurY > 38) {
    drawTechStackPillsRow(ctx, rightStartX, rCurY, rightW, 36, techStack);
  }
}

/**
 * HIRING-15: Stepped Shelf Podium
 * Wireframe: Offset Z-step vertical shelf divider separating left candidate specifications from right prominent career launchpad.
 */
async function renderHiringSteppedShelf({
  ctx, width, height, post, style, role, exp, loc, salary, qualification, employmentType, techStack, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const maxW = width - padX * 2;
  const availH = footerY - contentTopY;

  // 1. Draw Stepped Z-Divider Line
  const stepX = Math.round(width * (isLandscape ? 0.36 : 0.40));
  const topShelfY = contentTopY + Math.round(availH * 0.16);
  const bottomShelfY = footerY - Math.round(availH * 0.16);

  ctx.save();
  // Draw Left Shelf Container Polygon
  ctx.beginPath();
  ctx.moveTo(padX - 8, contentTopY - 10);
  ctx.lineTo(stepX, contentTopY - 10);
  ctx.lineTo(stepX, bottomShelfY);
  ctx.lineTo(width - padX + 8, bottomShelfY);
  ctx.lineTo(width - padX + 8, footerY + 10);
  ctx.lineTo(padX - 8, footerY + 10);
  ctx.closePath();

  const shelfGrad = ctx.createLinearGradient(padX, contentTopY, stepX, footerY);
  if (hasBg) {
    shelfGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
    shelfGrad.addColorStop(1, 'rgba(0, 128, 128, 0.35)');
  } else {
    shelfGrad.addColorStop(0, '#FFFFFF');
    shelfGrad.addColorStop(0.5, '#F0FDFA');
    shelfGrad.addColorStop(1, '#CCFBF1');
  }
  ctx.fillStyle = shelfGrad;
  ctx.fill();

  // Stepped dividing contour
  ctx.beginPath();
  ctx.moveTo(stepX, contentTopY - 10);
  ctx.lineTo(stepX, bottomShelfY);
  ctx.lineTo(width - padX + 8, bottomShelfY);
  ctx.strokeStyle = hasBg ? 'rgba(45, 212, 191, 0.85)' : TEAL_PRIMARY;
  ctx.lineWidth = 3;
  ctx.shadowColor = hasBg ? 'rgba(45, 212, 191, 0.60)' : 'rgba(0, 128, 128, 0.30)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // 2. Left Chamber Content ("h d" - hiring detail)
  const leftW = stepX - padX - 16;
  let lCurY = contentTopY + 14;

  ctx.save();
  ctx.font = '800 12px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('HIRING SPECIFICATIONS', padX, lCurY);
  ctx.restore();
  lCurY += 28;

  // Specification Rows Cards (only supplied)
  const leftSpecs = [
    qualification ? { label: 'QUALIFICATION', val: qualification } : null,
    exp ? { label: 'EXPERIENCE', val: exp } : null,
    loc ? { label: 'LOCATION', val: loc } : null,
    salary ? { label: 'SALARY / PACKAGE', val: salary } : null
  ].filter(Boolean);

  const specCardH = isLandscape ? 58 : 64;
  leftSpecs.forEach((ls) => {
    drawWhiteTealCard({ ctx, x: padX, y: lCurY, w: leftW, h: specCardH, radius: 10, hasBg });

    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ls.label, padX + 14, lCurY + 10);

    ctx.font = '800 13.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.fillText(ls.val, padX + 14, lCurY + 28);

    lCurY += specCardH + 10;
  });

  // Left Tech Stack Stack
  lCurY += 6;
  if (footerY - lCurY > 40) {
    drawTechStackPillsRow(ctx, padX, lCurY, leftW, 36, techStack.slice(0, 3));
  }

  // 3. Right Chamber Content ("h R" - hiring Role)
  const rightStartX = stepX + (isLandscape ? 20 : 26);
  const rightW = width - rightStartX - padX;
  let rCurY = contentTopY + 18;

  // Announcement Pill
  ctx.save();
  const annW = Math.min(220, rightW);
  drawRoundRect(ctx, rightStartX, rCurY, annW, 28, 8);
  ctx.fillStyle = hasBg ? 'rgba(45, 212, 191, 0.20)' : 'rgba(0, 128, 128, 0.10)';
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '800 12px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚀 EXECUTIVE HIRING DRIVE', rightStartX + annW / 2, rCurY + 14);
  ctx.restore();
  rCurY += 44;

  // Display "HIRING" Headline
  ctx.save();
  ctx.font = '700 36px "Caveat", cursive';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.textAlign = 'left';
  ctx.fillText('join our team as', rightStartX, rCurY);
  rCurY += 34;

  ctx.font = `900 ${isLandscape ? 38 : 46}px "Outfit", sans-serif`;
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  ctx.shadowColor = hasBg ? 'rgba(0, 0, 0, 0.95)' : 'rgba(0, 128, 128, 0.25)';
  ctx.shadowBlur = 10;
  const roleLines = wrapText(ctx, role, rightW).slice(0, 3);
  roleLines.forEach((l) => {
    ctx.fillText(l, rightStartX, rCurY + (isLandscape ? 30 : 38));
    rCurY += (isLandscape ? 38 : 46);
  });
  ctx.restore();
  rCurY += 14;

  // Right Key Highlights Checklist Card
  const pts = (Array.isArray(post?.requirements) && post.requirements.length > 0)
    ? post.requirements.slice(0, 6)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0)
    ? post.keyPoints.slice(0, 6)
    : (post?.source === 'groq' ? [] : [
      'Spearhead enterprise multi-agent platform architecture',
      'Drive high-concurrency real-time delivery',
      'Accelerate developer velocity and engineering craft'
    ]);

  const rightCardH = Math.min(140, bottomShelfY - rCurY - 12);
  if (rightCardH > 80 && pts.length > 0) {
    drawWhiteTealCard({ ctx, x: rightStartX, y: rCurY, w: rightW, h: rightCardH, radius: 14, hasBg });

    ctx.font = '800 12px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('WHAT YOU WILL LEAD & BUILD', rightStartX + 18, rCurY + 14);

    const ptGap15 = Math.min(26, Math.max(19, Math.floor((rightCardH - 42) / Math.max(1, pts.length))));
    pts.forEach((p, idx) => {
      const py = rCurY + 36 + (idx * ptGap15);
      if (py + 14 < rCurY + rightCardH) {
        drawCheckmarkIcon(ctx, rightStartX + 26, py + 4, 12, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
        ctx.font = `${pts.length > 4 ? '600 11.5px' : '600 13px'} "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.textBaseline = 'middle';
        const cleanP = String(p).replace(/^[✓•\-\*]\s*/, '').trim();
        const shortP = wrapText(ctx, cleanP, rightW - 54)[0] || cleanP;
        ctx.fillText(shortP, rightStartX + 42, py + 4);
      }
    });

    rCurY += rightCardH + 12;
  }

  // Bottom Shelf Perks Strip (non-Groq only)
  const botY = bottomShelfY + 12;
  const botH = footerY - botY;
  if (botH > 32 && post?.source !== 'groq') {
    drawWhiteTealCard({ ctx, x: padX, y: botY, w: maxW, h: botH, radius: 12, hasBg });
    const bPerks = ['Medical Coverage', 'Annual Bonus', 'Relocation Support'];
    const bpW = Math.round(maxW / 3);
    bPerks.forEach((bp, idx) => {
      ctx.font = '800 13px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bp, padX + (idx * bpW) + bpW / 2, botY + botH / 2);
    });
  }
}
