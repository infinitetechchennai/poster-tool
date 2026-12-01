/**
 * Hiring & Jobs Master Poster Renderer (1080 × 1080 px — Instagram Square)
 * Phase 8.2 — Mandatory Dynamic KEY SKILLS Bullet Section
 *
 * Preserves the approved Hiring Master design:
 * - White canvas, pale-mint & InfiniteTech Teal right geometric accents
 * - Top-left InfiniteTech AI logo (Brand Settings)
 * - Warm-orange WE ARE HIRING pill, bold dark-navy Job Title, orange accent bar
 * - Right-side circular recruitment photo with orange outer ring + white border + pan/zoom
 * - Short intro + icon-badged verified job details (Experience, Location, Work Mode, Employment Type)
 * - Mandatory KEY SKILLS bullet-point section (4–6 concise, readable role-relevant skills)
 * - Prominent InfiniteTech Teal rounded CTA button (APPLY NOW)
 * - Fixed full-width Teal Brand Settings footer
 */

import { drawRoundRect } from '../../utils/textLayout';
import { isValidSkillTerm, generateSuggestedSkillsForRole } from '../hiringBriefExtractor';

const LEFT_X = 64;
const CIRCLE_CX = 795;
const CIRCLE_CY = 576;
const CIRCLE_R_OUTER = 236;
const CIRCLE_R_WHITE = 214;
const CIRCLE_R_PHOTO = 206;
const FOOTER_Y = 968;
const FOOTER_H = 112;
const SAFETY_GAP = 36;
const MAX_CONTENT_Y = 620;

function getMaxLeftWidthAtY(y) {
  const dy = y - CIRCLE_CY;
  if (Math.abs(dy) >= CIRCLE_R_OUTER + 16) {
    return y < CIRCLE_CY ? 540 : 468;
  }
  const ringLeftX = CIRCLE_CX - Math.sqrt(CIRCLE_R_OUTER * CIRCLE_R_OUTER - dy * dy);
  return Math.max(300, Math.floor(ringLeftX - LEFT_X - SAFETY_GAP));
}

function wrapTextMeasured(ctx, text, getWidthForLineIdx) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const maxW = typeof getWidthForLineIdx === 'function' ? getWidthForLineIdx(lines.length) : getWidthForLineIdx;
    const cand = current + ' ' + words[i];
    if (ctx.measureText(cand).width <= maxW) {
      current = cand;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  if (current) lines.push(current);
  return lines;
}

function layoutJobTitleMeasured(ctx, rawTitle, startY = 214) {
  const title = String(rawTitle || 'OPEN POSITION').toUpperCase().replace(/\s+/g, ' ').trim();
  const MAX_END_Y = 368;

  for (let fontSize = 60; fontSize >= 34; fontSize -= 2) {
    const lineStep = Math.round(fontSize * 1.07);
    ctx.font = `900 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;

    const lines = wrapTextMeasured(ctx, title, (idx) => {
      const topY = startY + idx * lineStep;
      const botY = topY + fontSize;
      return Math.min(468, getMaxLeftWidthAtY(topY), getMaxLeftWidthAtY(botY));
    });

    const totalH = lines.length * lineStep;
    const fitsAllWidths = lines.every((l, idx) => {
      const botY = startY + idx * lineStep + fontSize;
      return ctx.measureText(l).width <= Math.min(468, getMaxLeftWidthAtY(botY));
    });

    if (lines.length <= 3 && startY + totalH <= MAX_END_Y && fitsAllWidths) {
      return { lines, fontSize, lineStep, endY: startY + totalH };
    }
  }

  const fontSize = 34;
  const lineStep = 38;
  ctx.font = `900 ${fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;
  const lines = wrapTextMeasured(ctx, title, 456).slice(0, 3);
  return { lines, fontSize, lineStep, endY: startY + lines.length * lineStep };
}

/**
 * Builds clean, deduplicated, semantically validated Hiring sections from post state.
 * Guarantees KEY SKILLS are populated (strictly validated against experience/location leakage)
 * unless the user explicitly deleted every skill in the editor.
 */
export function buildStructuredHiringSections(post, brand = null) {
  // 1. Job detail metadata pills (Experience, Location, Work Mode, Employment Type, Salary, Deadline)
  const metaPills = [];
  const seenMeta = new Set();

  const pushMeta = (icon, text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenMeta.has(key)) return;
    seenMeta.add(key);
    metaPills.push({ icon, text: clean });
  };

  const expRaw = String(post?.experience || '').trim();
  if (expRaw) {
    const cleanExp = expRaw.replace(/\s*experience$/i, '').trim() || expRaw;
    pushMeta('briefcase', `${cleanExp} Exp`);
  }

  const locRaw = String(post?.location || '').trim();
  const workModeRaw = String(post?.work_mode || post?.workMode || '').trim();

  if (locRaw) {
    const isLocWorkMode = /^(remote|hybrid|on-?site)$/i.test(locRaw);
    pushMeta(isLocWorkMode ? 'globe' : 'pin', locRaw);
  }
  if (workModeRaw && workModeRaw.toLowerCase() !== locRaw.toLowerCase()) {
    pushMeta('globe', workModeRaw);
  }

  const empRaw = String(post?.employment_type || post?.jobType || '').trim();
  if (empRaw) {
    pushMeta('clock', empRaw);
  }

  const salRaw = String(post?.salary || '').trim();
  if (salRaw) {
    pushMeta('salary', salRaw);
  }

  const deadlineRaw = String(post?.application_deadline || '').trim();
  if (deadlineRaw) {
    pushMeta('calendar', `Apply by ${deadlineRaw}`);
  }

  // 2. Mandatory KEY SKILLS (strictly validated — never contains experience, location, or salary)
  const hasExplicitArray = Array.isArray(post?.required_skills) || Array.isArray(post?.techStack);
  const rawSkills = Array.isArray(post?.required_skills)
    ? post.required_skills
    : (Array.isArray(post?.techStack) ? post.techStack : []);

  const skills = [];
  const seenSkills = new Set();
  for (const s of rawSkills) {
    const clean = String(s || '').trim();
    if (!clean || !isValidSkillTerm(clean)) continue;
    const key = clean.toLowerCase();
    if (!seenSkills.has(key)) {
      seenSkills.add(key);
      skills.push(clean);
    }
  }

  // If skills were not explicitly edited empty by the user and array is empty, auto-suggest role skills
  if (skills.length === 0 && post?.skills_source !== 'user-edited') {
    const roleTitle = post?.job_title || post?.role || post?.roleTitle || post?.headline || 'Software Engineer';
    const suggested = generateSuggestedSkillsForRole(roleTitle, post?.topic || '', post || {});
    for (const sk of suggested) {
      if (isValidSkillTerm(sk) && !seenSkills.has(sk.toLowerCase())) {
        seenSkills.add(sk.toLowerCase());
        skills.push(sk);
      }
    }
  }

  // 3. Optional verified responsibilities / qualifications / benefits (only when explicitly supplied)
  const extraBullets = [];
  const collectBullets = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      const clean = String(item || '').trim();
      if (!clean) continue;
      if (/^(remote|hybrid|on-?site)\s*(position|role|work)?$/i.test(clean)) continue;
      if (/^\d+\+?\s*(?:years?|yrs?)\s*(?:of)?\s*experience\s*(?:required)?$/i.test(clean)) continue;
      if (!extraBullets.some(b => b.toLowerCase() === clean.toLowerCase())) {
        extraBullets.push(clean);
      }
    }
  };
  collectBullets(post?.responsibilities);
  collectBullets(post?.qualifications);
  collectBullets(post?.benefits);
  if (extraBullets.length === 0) {
    collectBullets(post?.requirements);
  }

  // 4. Dedicated Application Instructions
  const hrEmail = String(post?.hr_email || brand?.hrEmail || 'hr@infinitetechai.com').trim();
  const applyHeading = String(post?.apply_heading || 'INTERESTED? APPLY NOW').trim().toUpperCase();
  const applyPrompt = String(post?.apply_prompt || 'Send your updated CV / Resume to:').trim();
  const applySubjectNote = String(post?.apply_subject_note || 'Mention the job title in the email subject line.').trim();

  return {
    metaPills,
    skills: skills.slice(0, 6),
    skillsSource: post?.skills_source || (hasExplicitArray ? 'supplied' : 'ai-suggested'),
    highlights: extraBullets.slice(0, 2),
    application: {
      heading: applyHeading,
      prompt: applyPrompt,
      email: hrEmail,
      subjectNote: applySubjectNote
    }
  };
}

export function buildVerifiedHiringDetails(post, brand = null) {
  return buildStructuredHiringSections(post, brand);
}

function drawMetaMiniIcon(ctx, type, cx, cy, color = '#018A83') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'briefcase') {
    ctx.strokeRect(cx - 6, cy - 3.2, 12, 8.2);
    ctx.beginPath();
    ctx.moveTo(cx - 2.6, cy - 3.2);
    ctx.lineTo(cx - 2.6, cy - 5.5);
    ctx.lineTo(cx + 2.6, cy - 5.5);
    ctx.lineTo(cx + 2.6, cy - 3.2);
    ctx.stroke();
  } else if (type === 'pin') {
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 4.5, Math.PI, 0);
    ctx.lineTo(cx, cy + 6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'globe') {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5.8, cy);
    ctx.lineTo(cx + 5.8, cy);
    ctx.moveTo(cx, cy - 5.8);
    ctx.quadraticCurveTo(cx + 3, cy, cx, cy + 5.8);
    ctx.moveTo(cx, cy - 5.8);
    ctx.quadraticCurveTo(cx - 3, cy, cx, cy + 5.8);
    ctx.stroke();
  } else if (type === 'clock') {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.4);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 2.8, cy + 1.6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTealCheckBadge(ctx, cx, cy, radius = 9) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#018A83';
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy + radius * 0.02);
  ctx.lineTo(cx - radius * 0.1, cy + radius * 0.34);
  ctx.lineTo(cx + radius * 0.44, cy - radius * 0.3);
  ctx.stroke();
  ctx.restore();
}

/**
 * Main Canvas Renderer for Hiring & Jobs Master Template (1080 × 1080 px)
 */
export function renderHiringMasterPoster1080({
  ctx,
  width = 1080,
  height = 1080,
  post,
  brand,
  logoImg = null,
  photoImg = null
}) {
  ctx.save();

  // 1. CLEAN WHITE BACKGROUND
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // 2. RIGHT-SIDE GEOMETRIC TEAL / PALE-MINT ACCENTS (Preserved approved design)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(618, 0);
  ctx.lineTo(1080, 0);
  ctx.lineTo(1080, FOOTER_Y);
  ctx.lineTo(740, FOOTER_Y);
  ctx.closePath();
  ctx.fillStyle = '#EDF8F7';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(746, 0);
  ctx.lineTo(1080, 0);
  ctx.lineTo(1080, 345);
  ctx.lineTo(918, 446);
  ctx.closePath();
  ctx.fillStyle = '#018A83';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(925, FOOTER_Y);
  ctx.lineTo(1080, FOOTER_Y);
  ctx.lineTo(1080, 840);
  ctx.closePath();
  ctx.fillStyle = 'rgba(1, 138, 131, 0.12)';
  ctx.fill();
  ctx.restore();

  // 3. TOP-LEFT INFINITETECH AI LOGO (Strictly from Brand Settings)
  const logoX = LEFT_X;
  const logoY = 44;
  const maxLogoW = 240;
  const maxLogoH = 64;
  const hasBrandLogo = brand && typeof brand.logoUrl === 'string'
    ? brand.logoUrl.trim().length > 0
    : Boolean(logoImg);

  if (hasBrandLogo && logoImg && logoImg.width > 0 && logoImg.height > 0) {
    const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height, 1);
    ctx.drawImage(logoImg, logoX, logoY, logoImg.width * scale, logoImg.height * scale);
  }

  // 4. FIXED RECRUITMENT LABEL PILL: "WE ARE HIRING"
  const pillX = LEFT_X;
  const pillY = 142;
  const pillH = 44;
  const labelText = 'WE ARE HIRING';
  ctx.font = "800 19px 'Plus Jakarta Sans', Inter, sans-serif";
  const pillW = Math.round(ctx.measureText(labelText).width + 44);

  ctx.save();
  drawRoundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = '#FDECE0';
  ctx.fill();
  ctx.fillStyle = '#D95E16';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, pillX + pillW / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  // 5. PRIMARY FOCUS: LARGE BOLD DYNAMIC JOB TITLE
  const rawRole = post?.job_title || post?.role || post?.roleTitle || post?.headline || 'OPEN POSITION';
  const titleLayout = layoutJobTitleMeasured(ctx, rawRole, 206);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#111C2D';
  ctx.font = `900 ${titleLayout.fontSize}px 'Plus Jakarta Sans', Inter, sans-serif`;

  for (let i = 0; i < titleLayout.lines.length; i++) {
    const baselineY = 206 + i * titleLayout.lineStep + titleLayout.fontSize;
    ctx.fillText(titleLayout.lines[i], LEFT_X, baselineY);
  }

  // 6. ORANGE ROUNDED HORIZONTAL ACCENT BAR
  const barY = titleLayout.endY + 14;
  ctx.save();
  drawRoundRect(ctx, LEFT_X, barY, 144, 8, 4);
  ctx.fillStyle = '#E56B1F';
  ctx.fill();
  ctx.restore();

  // 7. RIGHT-SIDE CIRCULAR PHOTOGRAPH FRAME (Preserved exact Phase 8 geometry + pan/zoom)
  ctx.save();
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, CIRCLE_R_OUTER, 0, Math.PI * 2);
  ctx.fillStyle = '#E56B1F';
  ctx.shadowColor = 'rgba(17, 28, 45, 0.12)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, CIRCLE_R_WHITE, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, CIRCLE_R_PHOTO, 0, Math.PI * 2);
  ctx.clip();

  if (photoImg && photoImg.width > 0 && photoImg.height > 0) {
    const photoD = CIRCLE_R_PHOTO * 2;
    const userZoom = Math.max(1.0, Math.min(2.5, Number(post?.imageScale) || 1.0));
    const userPanX = Math.max(-100, Math.min(100, Number(post?.imageX) || 0));
    const userPanY = Math.max(-100, Math.min(100, Number(post?.imageY) || 0));

    const baseCoverScale = Math.max(photoD / photoImg.width, photoD / photoImg.height);
    const finalScale = baseCoverScale * userZoom;
    const pw = photoImg.width * finalScale;
    const ph = photoImg.height * finalScale;

    const basePx = CIRCLE_CX - pw / 2;
    const basePy = CIRCLE_CY - ph / 2;
    const maxShiftX = Math.max(0, (pw - photoD) / 2);
    const maxShiftY = Math.max(0, (ph - photoD) / 2);

    ctx.drawImage(
      photoImg,
      basePx + (userPanX / 100) * maxShiftX,
      basePy + (userPanY / 100) * maxShiftY,
      pw,
      ph
    );
  } else {
    ctx.fillStyle = '#E2F1F0';
    ctx.fillRect(CIRCLE_CX - CIRCLE_R_PHOTO, CIRCLE_CY - CIRCLE_R_PHOTO, CIRCLE_R_PHOTO * 2, CIRCLE_R_PHOTO * 2);
  }
  ctx.restore();

  // 8. STRUCTURED RECRUITMENT CONTENT (Intro -> Verified Meta Badges -> Mandatory KEY SKILLS Bullets)
  const { metaPills, skills } = buildStructuredHiringSections(post, brand);
  const MAX_SKILLS_END_Y = 620; // Bound skills to leave dedicated clearance for Application Instructions & CTA

  let cursorY = barY + 34;

  // 8A. Teal Section Lead-in
  ctx.fillStyle = '#018A83';
  ctx.font = "800 20px 'Plus Jakarta Sans', Inter, sans-serif";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('JOIN OUR TEAM', LEFT_X, cursorY);
  cursorY += 12;

  // 8B. Concise Recruitment Introduction (dynamically bounded so KEY SKILLS always have ample space!)
  const introText = String(post?.introduction || post?.description || '').trim();
  if (introText) {
    const hasMeta = metaPills.length > 0;
    const introBudgetH = hasMeta ? 76 : 88;
    let introFont = 18;
    let introLineH = 25;
    let introLines = [];

    while (introFont >= 15) {
      introLineH = Math.round(introFont * 1.40);
      ctx.font = `400 ${introFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      introLines = wrapTextMeasured(ctx, introText, (idx) =>
        Math.min(456, getMaxLeftWidthAtY(cursorY + (idx + 1) * introLineH))
      );
      if (introLines.length * introLineH <= introBudgetH) break;
      introFont -= 1;
    }

    const maxLines = Math.max(2, Math.floor(introBudgetH / introLineH));
    const displayIntro = introLines.slice(0, maxLines);
    if (introLines.length > maxLines && displayIntro.length > 0) {
      displayIntro[displayIntro.length - 1] = displayIntro[displayIntro.length - 1].replace(/[,;:\s]+$/, '') + '…';
    }

    ctx.fillStyle = '#334155';
    ctx.font = `400 ${introFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
    for (let i = 0; i < displayIntro.length; i++) {
      ctx.fillText(displayIntro[i], LEFT_X, cursorY + (i + 1) * introLineH - 4);
    }
    cursorY += displayIntro.length * introLineH + 18;
  }

  // 8C. Job Details Icon Badges Row (Experience, Location, Work Mode, Employment Type, Salary, Deadline)
  if (metaPills.length > 0 && cursorY + 36 <= MAX_CONTENT_Y - 120) {
    const pillHeight = 35;
    const gapX = 9;
    const gapY = 8;
    let px = LEFT_X;
    let py = cursorY;

    ctx.font = "700 15px 'Plus Jakarta Sans', Inter, sans-serif";

    for (const pill of metaPills) {
      const textW = ctx.measureText(pill.text).width;
      const pw = Math.ceil(textW + 42);
      const rowMaxX = LEFT_X + Math.min(458, getMaxLeftWidthAtY(py + pillHeight / 2));

      if (px > LEFT_X && px + pw > rowMaxX) {
        px = LEFT_X;
        py += pillHeight + gapY;
      }
      if (py + pillHeight > MAX_CONTENT_Y - 110) break;

      ctx.save();
      drawRoundRect(ctx, px, py, pw, pillHeight, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      drawMetaMiniIcon(ctx, pill.icon, px + 18, py + pillHeight / 2, '#018A83');

      ctx.fillStyle = '#0F172A';
      ctx.font = "700 15px 'Plus Jakarta Sans', Inter, sans-serif";
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pill.text, px + 31, py + pillHeight / 2 + 0.5);
      ctx.restore();

      px += pw + gapX;
    }

    cursorY = py + pillHeight + 20;
  }

  // 8D. MANDATORY KEY SKILLS BULLET-POINT SECTION (4–6 concise, readable role-relevant skills)
  if (skills.length > 0) {
    ctx.fillStyle = '#018A83';
    ctx.font = "800 15px 'Plus Jakarta Sans', Inter, sans-serif";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const skLbl = 'KEY SKILLS';
    let lx = LEFT_X;
    for (let i = 0; i < skLbl.length; i++) {
      ctx.fillText(skLbl[i], lx, cursorY + 13);
      lx += ctx.measureText(skLbl[i]).width + 1.2;
    }
    cursorY += 24;

    const availSkillsH = Math.max(90, MAX_SKILLS_END_Y - cursorY);
    const displaySkills = skills.slice(0, 6);

    // Dynamically pick crisp bullet font & vertical row step so all skills fit comfortably above Application Instructions
    let skFont = 17;
    let skRowH = 28;
    while (skFont >= 14) {
      skRowH = Math.round(skFont * 1.58);
      if (displaySkills.length * skRowH <= availSkillsH) break;
      skFont -= 1;
    }

    const badgeR = skFont >= 16 ? 8.5 : 7.5;
    const textX = LEFT_X + badgeR * 2 + 12;

    for (let i = 0; i < displaySkills.length; i++) {
      if (cursorY + skRowH > MAX_SKILLS_END_Y + 10) break;
      const skillText = displaySkills[i];
      const rowMidY = cursorY + skRowH / 2;

      // Ensure each single-line bullet fits cleanly left of the circular photo frame
      const maxSkillW = Math.min(420, getMaxLeftWidthAtY(rowMidY) - (badgeR * 2 + 14));
      let itemFont = skFont;
      ctx.font = `600 ${itemFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (itemFont > 13 && ctx.measureText(skillText).width > maxSkillW) {
        itemFont -= 1;
        ctx.font = `600 ${itemFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }

      drawTealCheckBadge(ctx, LEFT_X + badgeR, rowMidY, badgeR);

      ctx.fillStyle = '#1E293B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(skillText, textX, rowMidY + 0.5);

      cursorY += skRowH;
    }
  }

  // 9. DEDICATED APPLICATION INSTRUCTIONS SECTION
  // Content:
  // - HOW TO APPLY (header)
  // - Interested candidates can share their updated CV/resume with us. (instructions)
  // - hr@infinitetechai.com (HR Email strictly from Brand Settings / verified user edit)
  // - Send your CV to hr@infinitetechai.com to apply. (closing line)
  const defaultHrEmail = String(brand?.hrEmail || 'hr@infinitetechai.com').trim();
  const hrEmail = post?.hr_email !== undefined ? String(post.hr_email).trim() : defaultHrEmail;
  const applyHeading = post?.apply_heading !== undefined
    ? String(post.apply_heading).trim().toUpperCase()
    : 'HOW TO APPLY';
  const applyPrompt = post?.apply_prompt !== undefined
    ? String(post.apply_prompt).trim()
    : 'Interested candidates can share their updated CV/resume with us.';
  const applySubjectNote = post?.apply_subject_note !== undefined
    ? String(post.apply_subject_note).trim()
    : `Send your CV to ${hrEmail || defaultHrEmail} to apply.`;

  const hasApplicationDetails = Boolean(applyHeading || applyPrompt || hrEmail || applySubjectNote);
  let appCardBottomY = cursorY;

  if (hasApplicationDetails) {
    const appCardX = LEFT_X;
    const appCardY = Math.max(cursorY + 16, 592);
    const cardMaxW = Math.min(456, getMaxLeftWidthAtY(appCardY + 60));
    const appCardW = Math.max(380, cardMaxW);
    const appCardH = 122;
    const cardR = 12;
    appCardBottomY = appCardY + appCardH;

    ctx.save();
    // Card soft background
    drawRoundRect(ctx, appCardX, appCardY, appCardW, appCardH, cardR);
    ctx.fillStyle = '#F0FDFA';
    ctx.fill();
    ctx.strokeStyle = '#CCFBF1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Solid teal left accent stripe
    drawRoundRect(ctx, appCardX, appCardY, 5, appCardH, 2.5);
    ctx.fillStyle = '#018A83';
    ctx.fill();

    const appTextX = appCardX + 18;
    const innerMaxW = appCardW - 34;
    let lineY = appCardY + 24;

    // 1. Heading ("HOW TO APPLY")
    if (applyHeading) {
      ctx.fillStyle = '#018A83';
      ctx.font = "800 13px 'Plus Jakarta Sans', Inter, sans-serif";
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(applyHeading, appTextX, lineY);
      lineY += 23;
    }

    // 2. Instructions ("Interested candidates can share their updated CV/resume with us.")
    if (applyPrompt) {
      let promptFont = 13.5;
      ctx.font = `600 ${promptFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (promptFont > 10.5 && ctx.measureText(applyPrompt).width > innerMaxW) {
        promptFont -= 0.5;
        ctx.font = `600 ${promptFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(applyPrompt, appTextX, lineY);
      lineY += 27;
    }

    // 3. HR Email ("hr@infinitetechai.com") - Prominent, high-contrast, bold
    if (hrEmail) {
      let emailFont = 19;
      ctx.font = `800 ${emailFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (emailFont > 13.5 && ctx.measureText(hrEmail).width > innerMaxW) {
        emailFont -= 1;
        ctx.font = `800 ${emailFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(hrEmail, appTextX, lineY);
      lineY += 24;
    }

    // 4. Closing line ("Send your CV to hr@infinitetechai.com to apply.")
    if (applySubjectNote) {
      let noteFont = 12.5;
      ctx.font = `500 ${noteFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      while (noteFont > 10 && ctx.measureText(applySubjectNote).width > innerMaxW) {
        noteFont -= 0.5;
        ctx.font = `500 ${noteFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      }
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(applySubjectNote, appTextX, Math.min(appCardY + appCardH - 16, lineY));
    }
    ctx.restore();
  }

  // 10. PROMINENT INFINITETECH TEAL ROUNDED CTA BUTTON (Preserved)
  const ctaText = String(post?.cta || post?.ctaText || 'APPLY NOW').trim().toUpperCase();
  if (ctaText) {
    const ctaY = hasApplicationDetails
      ? Math.min(874, appCardBottomY + 16)
      : Math.min(874, Math.max(cursorY + 32, 720));
    const CTA_H = 62;
    const maxBtnW = Math.min(445, getMaxLeftWidthAtY(ctaY + CTA_H / 2));
    let ctaFont = 22;
    let ctaTextW = 0;
    while (ctaFont >= 16) {
      ctx.font = `800 ${ctaFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
      ctaTextW = ctx.measureText(ctaText).width;
      if (ctaTextW + 72 <= maxBtnW) break;
      ctaFont -= 1;
    }
    const ctaBtnW = Math.min(maxBtnW, Math.max(270, Math.round(ctaTextW + 72)));

    ctx.save();
    ctx.shadowColor = 'rgba(1, 138, 131, 0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    drawRoundRect(ctx, LEFT_X, ctaY, ctaBtnW, CTA_H, 18);
    ctx.fillStyle = '#018A83';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${ctaFont}px 'Plus Jakarta Sans', Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, LEFT_X + ctaBtnW / 2, ctaY + CTA_H / 2 + 1);
  }

  // 10. FIXED FULL-WIDTH TEAL BRANDED FOOTER BAR (Strictly from Brand Settings)
  ctx.save();
  ctx.fillStyle = '#018A83';
  ctx.fillRect(0, FOOTER_Y, width, FOOTER_H);

  const phone = String(brand?.phone ?? '').trim();
  const website = String(brand?.websiteUrl ?? '').trim();
  const footerMidY = FOOTER_Y + FOOTER_H / 2 + 1;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = "700 24px 'Plus Jakarta Sans', Inter, sans-serif";
  ctx.textBaseline = 'middle';

  if (phone) {
    ctx.textAlign = 'left';
    ctx.fillText(`Reach Us: ${phone}`, LEFT_X, footerMidY);
  }
  if (website) {
    ctx.textAlign = 'right';
    ctx.fillText(website, width - LEFT_X, footerMidY);
  }
  ctx.restore();

  ctx.restore();
}
