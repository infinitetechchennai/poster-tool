/**
 * 10 Distinct Agency-Grade Product Showcase Poster Renderers in Clean White & Teal (#008080)
 * 
 * Strict 1-to-1 Mapping to designTemplates.js & templateDefaultContent.js:
 * - product-01: Step Into Infinity (3D Smartphone on Cylindrical Pedestal)
 * - product-02: AI Recommendations Matter More (Balance Scale Matrix)
 * - product-03: Next-Gen Cloud Analytics Studio (SaaS Telemetry Dashboard)
 * - product-04: SkyPro AI Voice Calling Device (Hardware 3D Showcase)
 * - product-05: PostCraft AI Studio Version 2.0 (Changelog & Feature Release)
 * - product-06: Your Workstation Just Got A Brain (Copilot AI Workstation)
 * - product-07: The Modern Mobile First Experience (Dual Device & Floating Badges)
 * - product-08: Innovation Begins With One Touch (Cybernetic Core)
 * - product-09: Enterprise AI Security & Governance Suite (Enterprise Cloud Security)
 * - product-10: Simplicity Is The Ultimate Sophistication (Minimalist Product Hero)
 */

import {
  drawRoundRect,
  wrapText,
  fitHeadline,
  drawCheckmarkIcon,
  drawSparkleIcon,
  drawZapIcon,
  drawRocketIcon,
  drawShieldIcon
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
  drawPosterTagline,
  drawWhiteTealCard,
  drawFloatingGlossyBadge,
  drawFeaturePillsRow,
  truncateToWidth
} from './sharedRendererUtils.js';


/**
 * Normalizes product features from either string keyPoints or object features
 * into a guaranteed [{ title, desc }] structure so canvas rendering never prints [object Object].
 * Strictly preserves real user/AI features. NEVER hallucinates or injects fake specifications.
 */
export function normalizeProductFeatures(post) {
  let rawList = [];
  if (Array.isArray(post?.features)) {
    rawList = post.features;
  } else if (post?.features === undefined && Array.isArray(post?.keyPoints) && post.keyPoints.length > 0) {
    rawList = post.keyPoints;
  } else {
    return [];
  }

  return rawList.map((item) => {
    let title = '';
    let desc = '';
    if (typeof item === 'object' && item !== null) {
      title = (item.title || item.name || '').trim();
      desc = (item.desc || item.description || '').trim();
    } else {
      const str = String(item || '').trim();
      const colonIdx = str.search(/[:–—]/);
      if (colonIdx > 0) {
        title = str.slice(0, colonIdx).trim();
        desc = str.slice(colonIdx + 1).trim();
      } else {
        const words = str.split(/\s+/);
        if (words.length > 3) {
          let splitAt = words.length > 7 ? 4 : 3;
          const preps = /^(with|and|for|to|in|on|at|by|of|from|across)$/i;
          if (preps.test(words[splitAt - 1]) && splitAt > 2) {
            splitAt -= 1;
          }
          title = words.slice(0, splitAt).join(' ').trim();
          desc = words.slice(splitAt).join(' ').trim();
        } else {
          title = str;
          desc = '';
        }
      }
    }
    return { title, desc };
  });
}

export async function renderProductTemplate({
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
  const headline = (post?.headline || post?.productName || post?.topic || (isGroq ? '' : 'Next-Gen Autonomous Product')).trim();
  const tagline = (post?.tagline || post?.subheadline || post?.description || (isGroq ? '' : 'Next-generation intelligence and operational velocity for modern teams.')).trim();
  const features = normalizeProductFeatures(post).slice(0, 4);

  const bgPattern = id === 'product-04' || id === 'product-08' ? 'warp-mesh' : 'dots';

  // 1. Clean White & Soft Light Teal Background (with subtle topic photo scrim if available)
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

  // 3. Layout Dispatcher based on template ID (All 10 distinct layouts)
  if (id === 'product-01') {
    await renderProductPedestalPhone({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-02') {
    await renderProductBalanceScale({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-03') {
    await renderProductDashboard({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-04') {
    await renderProductHardwareGadget({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-05') {
    await renderProductChangelog({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-06') {
    await renderProductCopilotWorkstation({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-07') {
    await renderProductMobileApp({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-08') {
    await renderProductCyberneticCore({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else if (id === 'product-09') {
    await renderProductSecuritySuite({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
  } else {
    // product-10 & default: Minimalist Product Hero
    await renderProductMinimalHero({ ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg });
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
 * Accurately detects the visual archetype for product showcases.
 * Maps topics to realistic domain visuals instead of generic waveforms.
 */
export function detectProductVisualArchetype(post = {}) {
  const explicit = String(post?.visualType || post?.poster_content?.visual_concept || '').trim().toLowerCase();
  if (['inventory', 'email', 'image-repair', 'automation', 'mobile', 'voice-calling', 'saas-dashboard'].includes(explicit)) {
    return explicit;
  }

  const text = `${post?.topic || ''} ${post?.headline || ''} ${post?.description || ''} ${post?.tagline || ''}`.toLowerCase();

  // 1. Image repair / Surviewer / Visual artifact removal
  if (/\b(surviewer|image\s+repair|visual\s+artifact|unwanted\s+area|fix\s+image|photo\s+repair|inpainting|defect)\b/.test(text)) {
    return 'image-repair';
  }

  // 2. Inventory / Stock / Retail / Warehouse / Shelf
  if (/\b(inventory|stock|warehouse|retail|shelf|sku|merchandise|store\s+management)\b/.test(text)) {
    return 'inventory';
  }

  // 3. Email / Inbox / Newsletter / Outreach / Campaign
  if (/\b(email|inbox|newsletter|mailing|campaign\s+outreach|cold\s+email)\b/.test(text)) {
    return 'email';
  }

  // 4. Voice / Audio / Calling (Phone / Speech)
  if (/\b(calling|voice|phone\s+agent|call\s+center|telephony|audio|speech|conversational\s+ai|sub-500ms)\b/.test(text)) {
    return 'voice-calling';
  }

  // 5. Workflow automation / Pipeline / Orchestration
  if (/\b(workflow|pipeline|orchestrat|multi-agent|zapier|trigger|action\s+flow)\b/.test(text)) {
    return 'automation';
  }

  // 6. Mobile app / iOS / Android / Smartphone app
  if (/\b(mobile\s+app|mobile\s+application|ios|android|smartphone\s+app|app\s+store|flutter|react\s+native)\b/.test(text)) {
    return 'mobile';
  }

  // Default to saas-dashboard
  return 'saas-dashboard';
}

/**
 * Renders domain-authentic vector visuals inside the phone mockup screen
 * replacing the generic audio waveform for non-audio products.
 */
function drawArchetypeCenterVisual(ctx, { archetype, cardX, cardY, cardW, cardH, cx, hasFeatures, post }) {
  if (archetype === 'inventory') {
    // ── INVENTORY ARCHETYPE (Neutral Illustrative Stock Interface) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('📦 INVENTORY OVERVIEW', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● DASHBOARD', cardX + cardW - 10, cardY + 16);

    const barTop = cardY + 26;
    const barItems = [
      { label: 'Category Alpha', pct: 0.84, color: '#2DD4BF' },
      { label: 'Category Beta', pct: 0.62, color: '#38BDF8' },
      { label: 'Category Gamma', pct: 0.78, color: '#10B981' }
    ];

    barItems.forEach((b, i) => {
      const by = barTop + (i * (hasFeatures ? 14 : 22));
      if (by + 10 > cardY + cardH - 10) return;

      ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.textAlign = 'left';
      ctx.fillText(b.label, cardX + 10, by + 8);

      const trackX = cardX + (cardW * 0.44);
      const trackW = cardW * 0.48;
      drawRoundRect(ctx, trackX, by + 1, trackW, 7, 3.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fill();

      drawRoundRect(ctx, trackX, by + 1, trackW * b.pct, 7, 3.5);
      ctx.fillStyle = b.color;
      ctx.fill();
    });

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('STOCK MANAGEMENT INTERFACE', cx, cardY + cardH - 12);
    }
  } else if (archetype === 'email') {
    // ── EMAIL ARCHETYPE (Neutral Illustrative Campaign Preview) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('✉️ CAMPAIGN OUTREACH', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#38BDF8';
    ctx.textAlign = 'right';
    ctx.fillText('● PREVIEW', cardX + cardW - 10, cardY + 16);

    drawRoundRect(ctx, cardX + 10, cardY + 24, cardW - 20, 20, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText('Subject: Campaign Preview', cardX + 16, cardY + 37);

    const metricY = cardY + 50;
    if (metricY + 16 <= cardY + cardH) {
      const pillW = (cardW - 26) / 2;
      drawRoundRect(ctx, cardX + 10, metricY, pillW, 20, 6);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('✓ Delivery Status', cardX + 14, metricY + 13);

      drawRoundRect(ctx, cardX + 16 + pillW, metricY, pillW, 20, 6);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.15)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.fillText('📈 Engagement Flow', cardX + 20 + pillW, metricY + 13);
    }

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#38BDF8';
      ctx.textAlign = 'center';
      ctx.fillText('EMAIL CAMPAIGN INTERFACE', cx, cardY + cardH - 12);
    }
  } else if (archetype === 'image-repair') {
    // ── IMAGE REPAIR (SURVIEWER) ARCHETYPE (Neutral Target & Repair Reticle) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('🔍 ARTIFACT DETECTION & REPAIR', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● ENGINE ACTIVE', cardX + cardW - 10, cardY + 16);

    const boxW = Math.round((cardW - 36) / 2);
    const boxH = hasFeatures ? 38 : 56;
    const boxY = cardY + 24;

    // Defect Box
    drawRoundRect(ctx, cardX + 10, boxY, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.40)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '800 8px "Outfit", sans-serif';
    ctx.fillStyle = '#F87171';
    ctx.textAlign = 'center';
    ctx.fillText('TARGET [ ✕ ]', cardX + 10 + boxW / 2, boxY + 14);

    ctx.font = '600 7px monospace';
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText('Detected Region', cardX + 10 + boxW / 2, boxY + boxH - 10);

    // Center Arrow
    ctx.font = '900 12px sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'center';
    ctx.fillText('➔', cx, boxY + boxH / 2 + 4);

    // Clean Repaired Box
    const rightBoxX = cardX + cardW - 10 - boxW;
    drawRoundRect(ctx, rightBoxX, boxY, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.60)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '800 8px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'center';
    ctx.fillText('REPAIRED [ ✓ ]', rightBoxX + boxW / 2, boxY + 14);

    ctx.font = '600 7px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText('Refined Image', rightBoxX + boxW / 2, boxY + boxH - 10);

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('IMAGE REPAIR PREVIEW', cx, cardY + cardH - 12);
    }
  } else if (archetype === 'automation') {
    // ── AUTOMATION ARCHETYPE (Neutral Connected Flow Pipeline) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('⚡ WORKFLOW PIPELINE', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● FLOW ACTIVE', cardX + cardW - 10, cardY + 16);

    const nodeY = cardY + (hasFeatures ? 26 : 32);
    const nodeW = Math.round((cardW - 44) / 3);
    const nodeH = hasFeatures ? 28 : 42;

    const nodes = [
      { label: 'TRIGGER', sub: 'Event Ingest', col: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' },
      { label: 'PROCESS', sub: 'Logic Step', col: '#2DD4BF', bg: 'rgba(45, 212, 191, 0.20)' },
      { label: 'ACTION', sub: 'Dispatch', col: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' }
    ];

    nodes.forEach((n, idx) => {
      const nx = cardX + 10 + idx * (nodeW + 12);
      drawRoundRect(ctx, nx, nodeY, nodeW, nodeH, 6);
      ctx.fillStyle = n.bg;
      ctx.fill();
      ctx.strokeStyle = n.col;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.font = '800 7px "Outfit", sans-serif';
      ctx.fillStyle = n.col;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, nx + nodeW / 2, nodeY + 12);

      if (!hasFeatures && nodeH > 30) {
        ctx.font = '500 6px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(n.sub, nx + nodeW / 2, nodeY + 24);
      }

      if (idx < 2) {
        ctx.font = '800 10px sans-serif';
        ctx.fillStyle = '#2DD4BF';
        ctx.textAlign = 'center';
        ctx.fillText('→', nx + nodeW + 6, nodeY + nodeH / 2 + 3);
      }
    });

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('WORKFLOW PIPELINE INTERFACE', cx, cardY + cardH - 12);
    }
  } else if (archetype === 'mobile') {
    // ── MOBILE APP ARCHETYPE (Neutral Business App Function Tiles) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('📱 BUSINESS HUB', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● APP INTERFACE', cardX + cardW - 10, cardY + 16);

    const tileW = (cardW - 28) / 2;
    const tileH = hasFeatures ? 20 : 34;
    const tiles = [
      { t: '📦 Orders', v: 'Management' },
      { t: '💬 Messages', v: 'Direct Channel' },
      { t: '📊 Analytics', v: 'Growth Insight' },
      { t: '⚡ Activity', v: 'Unified Stream' }
    ];

    tiles.forEach((t, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const tx = cardX + 10 + col * (tileW + 8);
      const ty = cardY + 24 + row * (tileH + 6);
      if (ty + tileH > cardY + cardH - 4) return;

      drawRoundRect(ctx, tx, ty, tileW, tileH, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(t.t, tx + 6, ty + (hasFeatures ? 13 : 14));

      if (!hasFeatures && tileH > 24) {
        ctx.font = '600 7px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#2DD4BF';
        ctx.fillText(t.v, tx + 6, ty + 26);
      }
    });

    if (!hasFeatures && cardH > 115) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 18, cardW - 20, 14, 7);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('MOBILE APPLICATION INTERFACE', cx, cardY + cardH - 8);
    }
  } else if (archetype === 'voice-calling') {
    // ── VOICE / CALLING ARCHETYPE (ONLY FOR AUDIO/CALLING TOPICS) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('🎙️ LIVE CALL STREAM', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● VOICE STREAM', cardX + cardW - 10, cardY + 16);

    const barCount = 11;
    const barW = hasFeatures ? 4 : 6;
    const barGap = hasFeatures ? 5 : 7;
    const totalW = barCount * barW + (barCount - 1) * barGap;
    const startX = cx - totalW / 2;
    const waveHeights = hasFeatures
      ? [10, 22, 38, 48, 54, 46, 36, 26, 18, 12, 8]
      : [14, 30, 52, 78, 94, 82, 60, 42, 28, 18, 10];

    waveHeights.forEach((h, bIdx) => {
      const bx = startX + bIdx * (barW + barGap);
      const by = cardY + 22 + (cardH - 34 - h) / 2;
      drawRoundRect(ctx, bx, by, barW, h, 2);
      const barGrad = ctx.createLinearGradient(bx, by, bx, by + h);
      barGrad.addColorStop(0, '#5EEAD4');
      barGrad.addColorStop(1, '#0D9488');
      ctx.fillStyle = barGrad;
      ctx.fill();
    });

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('VOICE AGENT INTERFACE', cx, cardY + cardH - 12);
    }
  } else {
    // ── SAAS / DASHBOARD ARCHETYPE (Neutral Telemetry Status) ──
    ctx.font = '800 9px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('⚡ PLATFORM TELEMETRY', cardX + 10, cardY + 16);

    ctx.font = '700 8px -apple-system, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'right';
    ctx.fillText('● TELEMETRY', cardX + cardW - 10, cardY + 16);

    const tileW = (cardW - 28) / 2;
    const tileH = hasFeatures ? 34 : 46;
    const tileY = cardY + 24;

    drawRoundRect(ctx, cardX + 10, tileY, tileW, tileH, 6);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
    ctx.fill();
    ctx.font = '700 8px "Outfit", sans-serif';
    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'left';
    ctx.fillText('System Health', cardX + 16, tileY + 14);
    ctx.font = '900 13px "Outfit", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Operational', cardX + 16, tileY + (hasFeatures ? 28 : 34));

    drawRoundRect(ctx, cardX + 18 + tileW, tileY, tileW, tileH, 6);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.font = '700 8px "Outfit", sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'left';
    ctx.fillText('Cluster Status', cardX + 24 + tileW, tileY + 14);
    ctx.font = '900 13px "Outfit", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Active', cardX + 24 + tileW, tileY + (hasFeatures ? 28 : 34));

    if (!hasFeatures && cardH > 100) {
      drawRoundRect(ctx, cardX + 10, cardY + cardH - 22, cardW - 20, 15, 7.5);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('PLATFORM TELEMETRY INTERFACE', cx, cardY + cardH - 12);
    }
  }
}

/**
 * PRODUCT-01: Step Into Infinity (3D Smartphone on Cylindrical Pedestal)
 */
async function renderProductPedestalPhone({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const cx = width / 2;
  const maxW = width - padX * 2;
  let curY = contentTopY;

  // Smart Title-Casing for Display Headline
  let displayHeadline = (headline || 'Step Into Infinity Today').trim();
  if (/^[a-z]/.test(displayHeadline)) {
    displayHeadline = displayHeadline
      .split(' ')
      .map(w => (w.length > 2 && !/^(and|or|the|in|on|at|to|for|of|with|a|an)$/i.test(w)) ? (w.charAt(0).toUpperCase() + w.slice(1)) : w)
      .join(' ');
  }

  const rawDesc = (post?.description || '').trim();
  const hasDesc = rawDesc && rawDesc !== tagline && rawDesc.length > 15;

  // Frosted Typography Plate - guarantees 100% razor-sharp contrast over photographic backgrounds
  if (hasBg) {
    const plateW = maxW - 20;
    const plateH = hasDesc ? 168 : 132;
    drawRoundRect(ctx, cx - plateW / 2, curY - 14, plateW, plateH, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: post?.headlinePrefix || 'PRODUCT LAUNCH',
    headline: displayHeadline,
    x: cx,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 70,
    minFs: 38,
    maxLines: 2,
    align: 'center',
    isLandscape
  });
  curY = hlInfo.bottomY + 10;

  curY = drawPosterTagline(ctx, tagline, cx, curY, maxW - 40, 'center', isLandscape ? 17 : 21);
  curY += 10;

  // Executive Description Card (Cleanly wrapped with high contrast)
  if (hasDesc) {
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#E2E8F0' : TEXT_MUTED;
    ctx.textAlign = 'center';
    const descLines = wrapText(ctx, rawDesc, maxW - 80).slice(0, 2);
    descLines.forEach((dl) => {
      ctx.fillText(dl, cx, curY);
      curY += 20;
    });
    curY += 8;
  }

  // Real features extracted or provided (guaranteed 0 to 4 items, never hallucinated)
  const featItems = (features && features.length > 0) ? features.slice(0, 4) : [];
  const availH = footerY - curY;

  // Dynamic layout adjustment: If 0 features, expand the phone hero so the zero-feature poster commands the center
  const hasFeatures = featItems.length > 0;
  const phoneW = hasFeatures ? 180 : (isLandscape ? 210 : 250);
  const phoneH = hasFeatures ? 240 : (isLandscape ? 260 : 320);
  const pedW = hasFeatures ? 280 : (isLandscape ? 310 : 360);
  const pedH = hasFeatures ? 42 : 48;
  const phoneX = cx - phoneW / 2;
  const phoneY = hasFeatures
    ? curY + 6
    : curY + (isLandscape ? 6 : 14);

  // Atmospheric Radial Spotlight Bloom - anchors the device in physical space
  ctx.save();
  const spotRadius = hasFeatures ? 210 : 280;
  const spotGrad = ctx.createRadialGradient(cx, phoneY + phoneH * 0.45, 24, cx, phoneY + phoneH * 0.45, spotRadius);
  spotGrad.addColorStop(0, 'rgba(45, 212, 191, 0.32)');
  spotGrad.addColorStop(0.55, 'rgba(0, 128, 128, 0.16)');
  spotGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.arc(cx, phoneY + phoneH * 0.45, spotRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cylindrical Pedestal Base
  const pedX = cx - pedW / 2;
  const pedY = phoneY + phoneH - 22;

  // Optical Ground Contact Shadow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, pedY + pedH - 4, pedW * 0.52, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.70)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, pedY + 20, pedW / 2, pedH / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 128, 128, 0.20)';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, pedY, pedW / 2, pedH / 2, 0, 0, Math.PI * 2);
  const pedGrad = ctx.createLinearGradient(cx - pedW / 2, pedY, cx + pedW / 2, pedY);
  pedGrad.addColorStop(0, '#FFFFFF');
  pedGrad.addColorStop(0.5, '#CCFBF1');
  pedGrad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = pedGrad;
  ctx.shadowColor = 'rgba(0, 128, 128, 0.28)';
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = TEAL_PRIMARY;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Smartphone Body
  drawRoundRect(ctx, phoneX, phoneY, phoneW, phoneH, 22);
  ctx.fillStyle = '#0F172A';
  ctx.shadowColor = 'rgba(0, 128, 128, 0.40)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Screen
  const screenX = phoneX + 7;
  const screenY = phoneY + 7;
  const screenW = phoneW - 14;
  const screenH = phoneH - 14;

  drawRoundRect(ctx, screenX, screenY, screenW, screenH, 16);
  ctx.fillStyle = '#091E24';
  ctx.fill();

  // Camera Island Notch
  drawRoundRect(ctx, cx - 22, phoneY + 11, 44, 11, 6);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  // Dedicated image inside phone screen if user explicitly uploaded one, or topicImg if no poster background photo
  const isDedicatedUpload = post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width;
  const heroImg = isDedicatedUpload
    ? post.uploadedImage
    : (!hasBg && topicImg && topicImg.width ? topicImg : null);

  if (heroImg) {
    ctx.save();
    ctx.beginPath();
    drawRoundRect(ctx, screenX, screenY, screenW, screenH, 16);
    ctx.clip();
    const img = heroImg;
    const scale = Math.max(screenW / img.width, screenH / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, screenX + (screenW - iw) / 2, screenY + (screenH - ih) / 2, iw, ih);
    ctx.restore();
  } else {
    // Vector Smartphone UI Content (Authentic, no fake stats or placeholder text)
    // 1. Status Bar Elements
    ctx.font = '600 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'left';
    ctx.fillText('9:41', screenX + 12, screenY + 14);

    // Status dots (signal / wifi / battery) on right
    ctx.beginPath();
    ctx.arc(screenX + screenW - 14, screenY + 11, 2.5, 0, Math.PI * 2);
    ctx.arc(screenX + screenW - 22, screenY + 11, 2, 0, Math.PI * 2);
    ctx.arc(screenX + screenW - 29, screenY + 11, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#2DD4BF';
    ctx.fill();

    // 2. Product Name / Screen Title (Never hallucinate fake names)
    if (post?.productName && post.productName.trim()) {
      ctx.font = `900 ${hasFeatures ? 13 : 16}px "Outfit", sans-serif`;
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText(truncateToWidth(ctx, post.productName.trim(), screenW - 24), cx, screenY + (hasFeatures ? 44 : 52));

      if (post?.tagline && post.tagline.trim()) {
        ctx.font = `500 ${hasFeatures ? 9 : 11}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(truncateToWidth(ctx, post.tagline.trim(), screenW - 28), cx, screenY + (hasFeatures ? 58 : 70));
      }
    } else {
      // Clean neutral pill badge (No fake claims or specific product names)
      const badgeW = Math.min(hasFeatures ? 120 : 144, screenW - 32);
      const badgeH = hasFeatures ? 20 : 24;
      const badgeY = screenY + (hasFeatures ? 34 : 42);
      drawRoundRect(ctx, cx - badgeW / 2, badgeY, badgeW, badgeH, badgeH / 2);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `800 ${hasFeatures ? 9 : 11}px "Outfit", sans-serif`;
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ PRODUCT PREVIEW', cx, badgeY + badgeH / 2 + 3);
    }

    // 3. Central Interactive Card
    const cardW = screenW - 24;
    const cardH = hasFeatures ? 78 : 136;
    const cardX = screenX + 12;
    const cardY = screenY + (hasFeatures ? 68 : 94);

    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (post?.highlight_metric) {
      // Real verified highlight metric
      ctx.font = '900 18px "Outfit", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(String(post.highlight_metric), cx, cardY + (hasFeatures ? 34 : 56));

      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.fillText('Key Metric', cx, cardY + (hasFeatures ? 54 : 80));
    } else if (features && features.length > 0 && features[0]?.title) {
      // Real feature 1 highlight
      ctx.font = '700 8px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('FEATURE SPOTLIGHT', cx, cardY + 22);

      ctx.font = '800 12px "Outfit", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(truncateToWidth(ctx, features[0].title, cardW - 16), cx, cardY + 40);

      if (features[0].desc) {
        ctx.font = '500 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(truncateToWidth(ctx, features[0].desc, cardW - 16), cx, cardY + 56);
      }
    } else {
      // Domain-Specific Visual Archetype Graphic (100% Vector Canvas, No fake claims)
      const archetype = detectProductVisualArchetype(post);
      drawArchetypeCenterVisual(ctx, { archetype, cardX, cardY, cardW, cardH, cx, hasFeatures, post });
    }

    // In zero-feature mode: draw subtle neutral UI preview bars below the card
    if (!hasFeatures && screenH > 320) {
      drawRoundRect(ctx, cardX + 8, cardY + cardH + 18, cardW - 16, 12, 6);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fill();

      drawRoundRect(ctx, cardX + 8, cardY + cardH + 36, (cardW - 16) * 0.65, 10, 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fill();
    }

    // 4. Phone Home Bar Indicator
    drawRoundRect(ctx, cx - 22, screenY + screenH - 14, 44, 4, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
  }
  ctx.restore();

  // Floating Badges on Left & Right
  const badgeSize = hasFeatures ? 60 : 72;
  drawFloatingGlossyBadge(ctx, phoneX - (hasFeatures ? 52 : 62), phoneY + (hasFeatures ? 70 : 110), badgeSize, '🚀', TEAL_PRIMARY, '#FFFFFF');
  drawFloatingGlossyBadge(ctx, phoneX + phoneW + (hasFeatures ? 52 : 62), phoneY + (hasFeatures ? 140 : 210), badgeSize, '⚡', TEAL_PRIMARY, '#FFFFFF');

  // ALL FEATURE CARDS (Dynamic 1..4 Feature Card Layout)
  const belowY = pedY + pedH + 18;
  const remH = footerY - belowY - 14;

  if (featItems.length > 0 && remH > 50) {
    const cardIcons = ['⚡', '🛡️', '🚀', '📈'];

    if (featItems.length === 4) {
      // 2x2 Grid (4 clean cards)
      const colW = Math.round((maxW - 16) / 2);
      const rowH = Math.min(104, Math.max(76, Math.floor((remH - 12) / 2)));

      featItems.forEach((f, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const fx = padX + (col * (colW + 16));
        const fy = belowY + (row * (rowH + 12));

        drawWhiteTealCard({ ctx, x: fx, y: fy, w: colW, h: rowH, radius: 14 });

        // Left Icon Badge
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardIcons[idx % cardIcons.length], fx + 26, fy + rowH / 2);

        // Feature Title
        ctx.font = '900 15px "Outfit", sans-serif';
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        if (hasBg) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
          ctx.shadowBlur = 6;
        }
        const cleanTitle = truncateToWidth(ctx, f.title || '', colW - 64);
        ctx.fillText(cleanTitle, fx + 52, fy + 26);
        ctx.shadowBlur = 0;

        // Feature Description
        if (f.desc) {
          ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const lines = wrapText(ctx, f.desc, colW - 64).slice(0, 2);
          let dy = fy + 46;
          lines.forEach((l) => {
            ctx.fillText(l, fx + 52, dy);
            dy += 16;
          });
        }
      });
    } else if (featItems.length === 3) {
      // 3 Columns
      const colW = Math.round((maxW - 24) / 3);
      const cardH = Math.min(116, Math.max(80, remH));

      featItems.forEach((f, idx) => {
        const fx = padX + (idx * (colW + 12));
        drawWhiteTealCard({ ctx, x: fx, y: belowY, w: colW, h: cardH, radius: 14 });

        // Icon at top left
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardIcons[idx % cardIcons.length], fx + 16, belowY + 22);

        // Title
        ctx.font = '900 14px "Outfit", sans-serif';
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
        ctx.textBaseline = 'alphabetic';
        const cleanTitle = truncateToWidth(ctx, f.title || '', colW - 56);
        ctx.fillText(cleanTitle, fx + 42, belowY + 26);

        // Description
        if (f.desc) {
          ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const lines = wrapText(ctx, f.desc, colW - 32).slice(0, 3);
          let dy = belowY + 48;
          lines.forEach((l) => {
            ctx.fillText(l, fx + 16, dy);
            dy += 16;
          });
        }
      });
    } else if (featItems.length === 2) {
      // 2 Columns
      const colW = Math.round((maxW - 16) / 2);
      const cardH = Math.min(110, Math.max(80, remH));

      featItems.forEach((f, idx) => {
        const fx = padX + (idx * (colW + 16));
        drawWhiteTealCard({ ctx, x: fx, y: belowY, w: colW, h: cardH, radius: 14 });

        // Left Icon Badge
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardIcons[idx % cardIcons.length], fx + 26, belowY + cardH / 2);

        // Title
        ctx.font = '900 15px "Outfit", sans-serif';
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        const cleanTitle = truncateToWidth(ctx, f.title || '', colW - 64);
        ctx.fillText(cleanTitle, fx + 52, belowY + 28);

        // Description
        if (f.desc) {
          ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const lines = wrapText(ctx, f.desc, colW - 64).slice(0, 2);
          let dy = belowY + 48;
          lines.forEach((l) => {
            ctx.fillText(l, fx + 52, dy);
            dy += 16;
          });
        }
      });
    } else if (featItems.length === 1) {
      // 1 Wide Card
      const cardW = Math.min(maxW, 640);
      const cardH = Math.min(96, Math.max(76, remH));
      const fx = cx - cardW / 2;
      const f = featItems[0];

      drawWhiteTealCard({ ctx, x: fx, y: belowY, w: cardW, h: cardH, radius: 14 });

      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cardIcons[0], fx + 36, belowY + cardH / 2);

      ctx.font = '900 16px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(truncateToWidth(ctx, f.title || '', cardW - 84), fx + 68, belowY + 30);

      if (f.desc) {
        ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
        const lines = wrapText(ctx, f.desc, cardW - 84).slice(0, 2);
        let dy = belowY + 52;
        lines.forEach((l) => {
          ctx.fillText(l, fx + 68, dy);
          dy += 18;
        });
      }
    }
    ctx.textAlign = 'left';
  } else if (remH > 50) {
    // ── ZERO-FEATURE ADAPTIVE MARKETING CONTENT ──
    renderZeroFeatureContentModules({
      ctx,
      post,
      cx,
      padX,
      maxW,
      startY: belowY,
      availH: remH,
      hasBg,
      isLandscape
    });
  }
}

/**
 * Renders adaptive marketing content modules when 0 feature cards exist.
 * Eliminates the 400px bottom void by rendering:
 * 1. Target Audience context pill
 * 2. 2-3 Grounded Benefit Highlight cards derived from Groq keyPoints / caption
 */
function renderZeroFeatureContentModules({
  ctx,
  post,
  cx,
  padX,
  maxW,
  startY,
  availH,
  hasBg,
  isLandscape
}) {
  let curY = startY;

  // 1. Target Audience Context Pill (Built for / Designed for)
  const rawAudience = (post?.targetAudience || '').trim();
  if (rawAudience) {
    const pillText = `🎯 DESIGNED FOR: ${rawAudience.toUpperCase()}`;
    ctx.font = `800 ${isLandscape ? 11 : 13}px "Outfit", sans-serif`;
    const textW = ctx.measureText(pillText).width;
    const pillW = Math.min(maxW - 32, textW + 36);
    const pillH = isLandscape ? 28 : 34;
    const pillX = cx - pillW / 2;

    drawRoundRect(ctx, pillX, curY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.50)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#2DD4BF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, cx, curY + pillH / 2);
    ctx.textBaseline = 'alphabetic';

    curY += pillH + (isLandscape ? 10 : 16);
  }

  // 2. Grounded Benefit Highlight Cards
  const rawPoints = Array.isArray(post?.keyPoints) ? post.keyPoints : [];
  const validPoints = rawPoints
    .map((p) => {
      if (typeof p === 'object' && p !== null) {
        return {
          title: (p.title || '').trim(),
          desc: (p.desc || '').trim()
        };
      }
      const str = String(p || '').trim();
      if (!str) return null;
      const colonIdx = str.search(/[:–—]/);
      if (colonIdx > 0) {
        return {
          title: str.slice(0, colonIdx).trim(),
          desc: str.slice(colonIdx + 1).trim()
        };
      }
      const words = str.split(/\s+/);
      if (words.length > 3) {
        let splitAt = words.length > 6 ? 4 : 3;
        return {
          title: words.slice(0, splitAt).join(' ').trim(),
          desc: words.slice(splitAt).join(' ').trim()
        };
      }
      return { title: str, desc: '' };
    })
    .filter(Boolean)
    .slice(0, 3);

  const remH = (startY + availH) - curY;
  const cardIcons = ['⚡', '🛡️', '📈', '✨', '🎯'];

  if (validPoints.length > 0 && remH > 50) {
    if (validPoints.length === 3) {
      // 3 Columns side by side
      const colW = Math.round((maxW - 24) / 3);
      const cardH = Math.min(isLandscape ? 84 : 124, Math.max(76, remH));

      validPoints.forEach((p, idx) => {
        const fx = padX + (idx * (colW + 12));
        drawWhiteTealCard({ ctx, x: fx, y: curY, w: colW, h: cardH, radius: 14 });

        // Icon at top left
        ctx.font = `${isLandscape ? 15 : 18}px sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardIcons[idx % cardIcons.length], fx + 16, curY + 22);

        // Title
        ctx.font = `900 ${isLandscape ? 12 : 14}px "Outfit", sans-serif`;
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
        ctx.textBaseline = 'alphabetic';
        const cleanTitle = truncateToWidth(ctx, p.title || '', colW - 56);
        ctx.fillText(cleanTitle, fx + 42, curY + 26);

        // Description
        if (p.desc) {
          ctx.font = `500 ${isLandscape ? 10 : 11}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const lines = wrapText(ctx, p.desc, colW - 32).slice(0, 3);
          let dy = curY + 48;
          lines.forEach((l) => {
            ctx.fillText(l, fx + 16, dy);
            dy += 16;
          });
        }
      });
    } else if (validPoints.length === 2) {
      // 2 Columns
      const colW = Math.round((maxW - 16) / 2);
      const cardH = Math.min(isLandscape ? 84 : 116, Math.max(76, remH));

      validPoints.forEach((p, idx) => {
        const fx = padX + (idx * (colW + 16));
        drawWhiteTealCard({ ctx, x: fx, y: curY, w: colW, h: cardH, radius: 14 });

        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardIcons[idx % cardIcons.length], fx + 26, curY + cardH / 2);

        ctx.font = `900 ${isLandscape ? 13 : 15}px "Outfit", sans-serif`;
        ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        const cleanTitle = truncateToWidth(ctx, p.title || '', colW - 64);
        ctx.fillText(cleanTitle, fx + 52, curY + 28);

        if (p.desc) {
          ctx.font = `500 ${isLandscape ? 11 : 12}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const lines = wrapText(ctx, p.desc, colW - 64).slice(0, 2);
          let dy = curY + 48;
          lines.forEach((l) => {
            ctx.fillText(l, fx + 52, dy);
            dy += 16;
          });
        }
      });
    } else {
      // 1 Wide Card
      const cardW = Math.min(maxW, 640);
      const cardH = Math.min(isLandscape ? 80 : 96, Math.max(70, remH));
      const fx = cx - cardW / 2;
      const p = validPoints[0];

      drawWhiteTealCard({ ctx, x: fx, y: curY, w: cardW, h: cardH, radius: 14 });

      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cardIcons[0], fx + 36, curY + cardH / 2);

      ctx.font = `900 ${isLandscape ? 14 : 16}px "Outfit", sans-serif`;
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(truncateToWidth(ctx, p.title || '', cardW - 84), fx + 68, curY + 30);

      if (p.desc) {
        ctx.font = `500 ${isLandscape ? 11 : 13}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
        const lines = wrapText(ctx, p.desc, cardW - 84).slice(0, 2);
        let dy = curY + 52;
        lines.forEach((l) => {
          ctx.fillText(l, fx + 68, dy);
          dy += 18;
        });
      }
    }
  } else if (remH > 60 && (post?.description || post?.tagline)) {
    // Value Proposition Fallback Card
    const cardH = Math.min(100, remH);
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: cardH, radius: 14 });

    ctx.font = '900 13px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'left';
    ctx.fillText('💎 VALUE PROPOSITION', padX + 20, curY + 24);

    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
    const descText = post.description || post.tagline;
    let dy = curY + 44;
    wrapText(ctx, descText, maxW - 40).slice(0, 2).forEach((l) => {
      ctx.fillText(l, padX + 20, dy);
      dy += 18;
    });
  }
}

/**
 * PRODUCT-02: Balance Scale Matrix (AI Recommendations Matter More)
 */
async function renderProductBalanceScale({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'RANKING MATRIX 2027',
    headline: headline || 'AI Recommendations Matter More.',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // Comparison Matrix (Traditional Search vs AI Recommendations)
  const colW = Math.round((maxW - 24) / 2);
  const colH = footerY - curY - 20;

  // Left Column: Traditional Search
  drawWhiteTealCard({ ctx, x: padX, y: curY, w: colW, h: colH, radius: 18 });

  ctx.font = '900 22px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_MUTED;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 6;
  }
  ctx.fillText('🔍  TRADITIONAL SEARCH', padX + 24, curY + 24);
  ctx.shadowBlur = 0;

  const leftItems = (post?.beforePoints && post.beforePoints.length > 0) ? post.beforePoints.slice(0, 4) : ['Keyword link matching', 'High ad-clutter & drop-off', 'Zero intent reasoning', 'Declining CTR across web'];
  let y1 = curY + 76;
  leftItems.forEach(item => {
    drawRoundRect(ctx, padX + 20, y1, colW - 40, 48, 10);
    ctx.fillStyle = hasBg ? 'rgba(255, 255, 255, 0.08)' : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = hasBg ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 128, 128, 0.1)';
    ctx.stroke();

    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_DARK;
    ctx.textBaseline = 'middle';
    ctx.fillText(item, padX + 36, y1 + 24);
    y1 += 60;
  });

  // Right Column: AI Engine Recommendations
  const rightX = padX + colW + 24;
  drawRoundRect(ctx, rightX, curY, colW, colH, 18);
  ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.45)' : TEAL_BG_TINT;
  ctx.fill();
  ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '900 22px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#5EEAD4' : TEAL_PRIMARY;
  ctx.textBaseline = 'top';
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 6;
  }
  ctx.fillText('⚡  AI AGENT RECOMMENDATIONS', rightX + 24, curY + 24);
  ctx.shadowBlur = 0;

  const rightItems = (features && features.length > 0) ? features.slice(0, 4) : [];
  let y2 = curY + 76;
  if (rightItems.length > 0) {
    rightItems.forEach(item => {
      drawRoundRect(ctx, rightX + 20, y2, colW - 40, 48, 10);
      ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.65)' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_BORDER;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEAL_PRIMARY;
      ctx.textBaseline = 'middle';
      const label = truncateToWidth(ctx, item.title || item.desc || 'AI Capability', colW - 80);
      ctx.fillText(`✓  ${label}`, rightX + 36, y2 + 24);
      y2 += 60;
    });
  } else {
    // Clean summary card when no explicit feature list provided
    drawRoundRect(ctx, rightX + 20, y2, colW - 40, 110, 12);
    ctx.fillStyle = hasBg ? 'rgba(15, 23, 42, 0.65)' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = hasBg ? '#2DD4BF' : TEAL_BORDER;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textBaseline = 'alphabetic';
    const textLines = wrapText(ctx, tagline || 'High-converting brand authority placement & verified citations.', colW - 80).slice(0, 3);
    let dy = y2 + 32;
    textLines.forEach(l => {
      ctx.fillText(l, rightX + 36, dy);
      dy += 22;
    });
  }
}

/**
 * PRODUCT-03: Next-Gen Cloud Analytics Studio (SaaS Telemetry Dashboard)
 */
async function renderProductDashboard({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'CLOUD ANALYTICS STUDIO',
    headline: headline || 'Next-Gen Cloud Analytics Studio',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  curY = drawFeaturePillsRow(ctx, padX, curY, features, maxW);

  // Vector Web Dashboard Mockup in Center
  const dashH = footerY - curY - 20;
  if (dashH > 160) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: dashH, radius: 18 });

    // Inner Telemetry Grid
    const innerW = maxW - 40;
    const innerH = dashH - 40;

    if (post?.source === 'groq') {
      const kpiCards = [
        post?.highlight_metric ? { t: 'Highlight', v: String(post.highlight_metric) } : null,
        ...features.slice(0, 2).map((f) => ({ t: f.desc ? truncateToWidth(ctx, f.desc, 220) : 'Capability', v: f.title }))
      ].filter(Boolean);
      if (kpiCards.length > 0) {
        const colW = Math.round((innerW - (12 * (kpiCards.length - 1))) / kpiCards.length);
        kpiCards.forEach((k, i) => {
          const kx = padX + 20 + (i * (colW + 12));
          drawRoundRect(ctx, kx, curY + 20, colW, 96, 12);
          ctx.fillStyle = i === 0 ? TEAL_PRIMARY : (hasBg ? 'rgba(0, 128, 128, 0.40)' : TEAL_BG_TINT);
          ctx.fill();
          ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = i === 0 ? '#CCFBF1' : (hasBg ? '#CBD5E1' : TEXT_MUTED);
          ctx.textAlign = 'left';
          ctx.fillText(truncateToWidth(ctx, k.t, colW - 36), kx + 18, curY + 44);
          ctx.font = '900 22px "Outfit", sans-serif';
          ctx.fillStyle = i === 0 ? '#FFFFFF' : (hasBg ? '#FFFFFF' : TEAL_PRIMARY);
          ctx.fillText(truncateToWidth(ctx, String(k.v || ''), colW - 36), kx + 18, curY + 80);
        });
      } else if (post?.description) {
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        ctx.textAlign = 'left';
        let dy = curY + 44;
        wrapText(ctx, post.description, innerW - 36).slice(0, 4).forEach((l) => {
          ctx.fillText(l, padX + 24, dy);
          dy += 28;
        });
      } else {
        // Clean neutral telemetry frame without fake metrics
        drawRoundRect(ctx, padX + 20, curY + 24, innerW, innerH - 48, 12);
        ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.20)' : TEAL_BG_TINT;
        ctx.fill();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = '700 14px "Outfit", sans-serif';
        ctx.fillStyle = '#2DD4BF';
        ctx.textAlign = 'center';
        ctx.fillText('PRODUCT OVERVIEW', width / 2, curY + (innerH / 2) - 10);
      }
    } else if (post?.description) {
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      ctx.textAlign = 'left';
      let dy = curY + 44;
      wrapText(ctx, post.description, innerW - 36).slice(0, 4).forEach((l) => {
        ctx.fillText(l, padX + 24, dy);
        dy += 28;
      });
    } else {
      // Clean neutral telemetry frame without fake metrics
      drawRoundRect(ctx, padX + 20, curY + 24, innerW, innerH - 48, 12);
      ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.20)' : TEAL_BG_TINT;
      ctx.fill();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '700 14px "Outfit", sans-serif';
      ctx.fillStyle = '#2DD4BF';
      ctx.textAlign = 'center';
      ctx.fillText('PRODUCT OVERVIEW', width / 2, curY + (innerH / 2) - 10);
    }
  }
}

/**
 * PRODUCT-04: Hardware & Gadget 3D Showcase (SkyPro AI Voice Calling Device)
 */
async function renderProductHardwareGadget({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'HARDWARE INNOVATION',
    headline: headline || 'SkyPro AI Voice Calling Device',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // Circular Pedestal & Device Frame
  const cardH = footerY - curY - 20;
  drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: cardH, radius: 20 });

  const heroImg = (post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width)
    ? post.uploadedImage
    : (topicImg && topicImg.width ? topicImg : null);

  if (heroImg) {
    ctx.save();
    ctx.beginPath();
    drawRoundRect(ctx, padX + 12, curY + 12, maxW - 24, cardH - 24, 16);
    ctx.clip();
    const img = heroImg;
    const scale = Math.max((maxW - 24) / img.width, (cardH - 24) / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, padX + 12 + (maxW - 24 - iw) / 2, curY + 12 + (cardH - 24 - ih) / 2, iw, ih);
    ctx.restore();
  } else {
    // Vector Smart Gadget Representation
    const cx = width / 2;
    const cy = curY + cardH * 0.46;

    // Glowing Halo Rings
    for (let r = 80; r <= 160; r += 40) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 128, 128, ${0.35 - (r / 500)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Central Smart Orb Device
    ctx.beginPath();
    ctx.arc(cx, cy, 64, 0, Math.PI * 2);
    const orbGrad = ctx.createLinearGradient(cx - 64, cy - 64, cx + 64, cy + 64);
    orbGrad.addColorStop(0, TEAL_LIGHT);
    orbGrad.addColorStop(1, TEAL_PRIMARY);
    ctx.fillStyle = orbGrad;
    ctx.shadowColor = 'rgba(0, 128, 128, 0.40)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = '900 24px "Outfit", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VOICE AI', cx, cy);

    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText('Noise-Canceling Dual Microphones · Instant Neural Sync', cx, curY + cardH - 36);
    ctx.shadowBlur = 0;
  }
}

/**
 * PRODUCT-05: PostCraft AI Studio Version 2.0 (Changelog & Feature Release)
 */
async function renderProductChangelog({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'RELEASE 2.0 ANNOUNCEMENT',
    headline: headline || 'PostCraft AI Studio Version 2.0',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // Feature Changelog Cards (Dynamic from features or grounded keyPoints)
  const logItems = (features && features.length > 0)
    ? features.slice(0, 4)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0
      ? post.keyPoints.slice(0, 3).map((p) => {
          if (typeof p === 'object' && p !== null) return { title: p.title || '', desc: p.desc || '' };
          const s = String(p).trim();
          const ci = s.search(/[:–—]/);
          return ci > 0 ? { title: s.slice(0, ci).trim(), desc: s.slice(ci + 1).trim() } : { title: s, desc: '' };
        })
      : []);

  if (logItems.length > 0) {
    const availLogH = footerY - curY - 16;
    const logH = Math.min(84, Math.floor((availLogH - (12 * (logItems.length - 1))) / logItems.length));
    logItems.forEach((l, idx) => {
      drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: logH, radius: 14 });

      drawRoundRect(ctx, padX + 18, curY + 16, 140, 28, 8);
      ctx.fillStyle = TEAL_PRIMARY;
      ctx.fill();

      ctx.font = '800 11px "Outfit", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`FEATURE 0${idx + 1}`, padX + 88, curY + 30);

      ctx.font = '900 20px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
        ctx.shadowBlur = 6;
      }
      ctx.textAlign = 'left';
      const cleanTitle = truncateToWidth(ctx, l.title || '', maxW - 200);
      ctx.fillText(cleanTitle, padX + 176, curY + 30);
      ctx.shadowBlur = 0;

      if (l.desc) {
        ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
        const cleanDesc = truncateToWidth(ctx, l.desc, maxW - 40);
        ctx.fillText(cleanDesc, padX + 18, curY + 64);
      }

      curY += logH + 14;
    });
  } else if (post?.description) {
    const cardH = Math.min(140, footerY - curY - 20);
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: cardH, radius: 14 });
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let dy = curY + 36;
    wrapText(ctx, post.description, maxW - 48).slice(0, 3).forEach(l => {
      ctx.fillText(l, padX + 24, dy);
      dy += 26;
    });
    curY += cardH + 14;
  }

  // Bottom Performance Metrics Strip (only when real highlight_metric is present)
  const remH = footerY - curY - 14;
  if (remH > 50 && post?.highlight_metric) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: remH, radius: 14 });
    ctx.font = '900 24px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'center';
    ctx.fillText(String(post.highlight_metric), padX + maxW / 2, curY + remH * 0.52);
    ctx.textAlign = 'left';
  }
}

/**
 * PRODUCT-06: Copilot AI Workstation
 * "Your Workstation Just Got A Brain"
 */
async function renderProductCopilotWorkstation({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'AUTONOMOUS WORKSTATION',
    headline: headline || 'Your Workstation Just Got A Brain',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // 4 Feature Pills
  curY = drawFeaturePillsRow(ctx, padX, curY, features, maxW);

  // Big Terminal / Workstation Preview
  const boxH = footerY - curY - 20;
  drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: boxH, radius: 18 });

  ctx.font = '900 24px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
  ctx.fillText('Autonomous Engineering & Growth Copilot', padX + 24, curY + 32);

  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 6;
  }
  ctx.fillText('Equipped with deep codebase synthesis, automated test runners, and real-time execution.', padX + 24, curY + 68);
  ctx.shadowBlur = 0;
}

/**
 * PRODUCT-07: The Modern Mobile First Experience
 */
async function renderProductMobileApp({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'MOBILE FIRST EXPERIENCE',
    headline: headline || 'The Modern Mobile First Experience',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // 3 Feature Cards
  const colW = Math.round((maxW - 36) / 3);
  const colH = footerY - curY - 20;

  const featSlice07 = (features && features.length > 0)
    ? features.slice(0, 4)
    : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0
      ? post.keyPoints.slice(0, 3).map((p) => {
          if (typeof p === 'object' && p !== null) return { title: p.title || '', desc: p.desc || '' };
          const s = String(p).trim();
          const ci = s.search(/[:–—]/);
          return ci > 0 ? { title: s.slice(0, ci).trim(), desc: s.slice(ci + 1).trim() } : { title: s, desc: '' };
        })
      : []);
  const icons07 = ['📱', '⚡', '🎯', '🚀'];
  const cards = featSlice07.map((f, i) => ({
    icon: icons07[i % icons07.length],
    t: f.title || '',
    d: f.desc || ''
  }));
  if (cards.length === 0 && post?.source !== 'groq') {
    cards.push(
      { icon: '📱', t: 'Responsive Canvas', d: 'Pixel-perfect rendering across square, portrait, and banner.' },
      { icon: '⚡', t: 'Sub-Second Export', d: 'Download uncompressed PNG or copy direct to clipboard.' },
      { icon: '🎯', t: 'High-Converting CTAs', d: 'Engineered for maximum click-through on LinkedIn and X.' },
      { icon: '🚀', t: 'Autonomous AI', d: 'Zero-config dynamic post generation in seconds.' }
    );
  }

  if (cards.length > 0) {
    const cCount = cards.length;
    const colW4 = Math.round((maxW - (16 * (cCount - 1))) / cCount);
    cards.forEach((c, idx) => {
      const cx = padX + (idx * (colW4 + 16));
      drawWhiteTealCard({ ctx, x: cx, y: curY, w: colW4, h: colH, radius: 18 });

      ctx.font = '36px sans-serif';
      ctx.fillText(c.icon, cx + 22, curY + 44);

      ctx.font = '900 22px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
        ctx.shadowBlur = 6;
      }
      ctx.fillText(truncateToWidth(ctx, c.t, colW4 - 44), cx + 22, curY + 96);
      ctx.shadowBlur = 0;

      if (c.d) {
        ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
        let dy = curY + 130;
        wrapText(ctx, c.d, colW4 - 44).forEach(l => {
          ctx.fillText(l, cx + 22, dy);
          dy += 24;
        });
      }
    });
  } else if (post?.description) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: colH, radius: 18 });
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    let dy = curY + 48;
    wrapText(ctx, post.description, maxW - 48).slice(0, 5).forEach(l => {
      ctx.fillText(l, padX + 24, dy);
      dy += 28;
    });
  }
}

/**
 * PRODUCT-08: Innovation Begins With One Touch (Cybernetic Core)
 */
async function renderProductCyberneticCore({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'TOUCH OF INNOVATION',
    headline: headline || 'Innovation Begins With One Touch',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // Center Touch Glass Card
  const boxH = footerY - curY - 20;
  drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: boxH, radius: 20 });

  const cx = width / 2;
  const cy = curY + boxH * 0.44;

  // Pulsing Touch Rings
  for (let r = 40; r <= 140; r += 32) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 128, 128, ${0.40 - (r / 400)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Central Touch Point
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fillStyle = TEAL_PRIMARY;
  ctx.shadowColor = TEAL_PRIMARY;
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.font = '900 22px "Outfit", sans-serif';
  ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
  if (hasBg) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
    ctx.shadowBlur = 8;
  }
  ctx.textAlign = 'center';
  ctx.fillText('ONE-CLICK SYNTHESIS ACROSS ALL 50 TEMPLATES', cx, curY + boxH - 36);
  ctx.shadowBlur = 0;
}

/**
 * PRODUCT-09: Enterprise AI Security & Governance Suite
 */
async function renderProductSecuritySuite({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  let curY = contentTopY;
  const maxW = width - padX * 2;

  const hlInfo = drawPosterHeadline(ctx, {
    kicker: 'ENTERPRISE SUITE',
    headline: headline || 'Enterprise AI Security & Governance Suite',
    x: padX,
    y: curY,
    maxW,
    initialFs: isLandscape ? 52 : 72,
    minFs: 38,
    maxLines: 2,
    isLandscape
  });
  curY = hlInfo.bottomY + 14;

  curY = drawPosterTagline(ctx, tagline, padX, curY, maxW, 'left', isLandscape ? 17 : 22);
  curY += 16;

  // Security Badges Grid (1..4 items dynamic, 0 items clean summary)
  const suites = (features && features.length > 0) ? features.slice(0, 4) : [];
  const bW = Math.round((maxW - 20) / 2);
  const bH = 100;

  if (suites.length > 0) {
    suites.forEach((s, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = padX + (col * (bW + 20));
      const sy = curY + (row * (bH + 18));

      drawWhiteTealCard({ ctx, x: sx, y: sy, w: bW, h: bH, radius: 16 });
      drawShieldIcon(ctx, sx + 22, sy + 24, 28, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

      ctx.font = '900 20px "Outfit", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      if (hasBg) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
        ctx.shadowBlur = 6;
      }
      ctx.fillText(s.title, sx + 64, sy + 26);
      ctx.shadowBlur = 0;

      if (s.desc) {
        ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
        let dy = sy + 54;
        wrapText(ctx, s.desc, bW - 84).slice(0, 2).forEach(l => {
          ctx.fillText(l, sx + 64, dy);
          dy += 22;
        });
      }
    });
    curY += (Math.ceil(suites.length / 2) * (bH + 18)) + 18;
  } else if (post?.description) {
    const cardH = Math.min(140, footerY - curY - 20);
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: cardH, radius: 16 });
    drawShieldIcon(ctx, padX + 24, curY + 28, 32, hasBg ? '#2DD4BF' : TEAL_PRIMARY);
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let dy = curY + 40;
    wrapText(ctx, post.description, maxW - 88).slice(0, 3).forEach(l => {
      ctx.fillText(l, padX + 72, dy);
      dy += 26;
    });
    curY += cardH + 18;
  }

  // Real verified highlight metric if present
  const remH = footerY - curY - 14;
  if (remH > 50 && post?.highlight_metric) {
    drawWhiteTealCard({ ctx, x: padX, y: curY, w: maxW, h: remH, radius: 14 });
    ctx.font = '900 24px "Outfit", sans-serif';
    ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    ctx.textAlign = 'center';
    ctx.fillText(String(post.highlight_metric), padX + maxW / 2, curY + remH * 0.52);
    ctx.textAlign = 'left';
  }
}

/**
 * PRODUCT-10 & DEFAULT: Minimalist Product Hero
 * "Simplicity Is The Ultimate Sophistication"
 */
async function renderProductMinimalHero({
  ctx, width, height, post, style, headline, tagline, features, padX, contentTopY, footerY, isLandscape, topicImg
}) {
  const hasBg = Boolean(ctx.__hasBackgroundImage);
  const cx = width / 2;
  let curY = contentTopY + 20;

  // Massive Minimalist Headline
  ctx.font = `900 ${isLandscape ? 60 : 82}px "Outfit", sans-serif`;
  ctx.textAlign = 'center';

  const lines = wrapText(ctx, headline || 'Simplicity Is The Ultimate Sophistication', width - padX * 2);
  lines.forEach((l, i) => {
    if (i === lines.length - 1) {
      ctx.fillStyle = hasBg ? '#2DD4BF' : TEAL_PRIMARY;
    } else {
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
    }
    if (hasBg) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 12;
    }
    ctx.fillText(l, cx, curY);
    ctx.shadowBlur = 0;
    curY += (isLandscape ? 66 : 90);
  });
  curY += 24;

  curY = drawPosterTagline(ctx, tagline, cx, curY, width - padX * 2, 'center', isLandscape ? 18 : 24);
  curY += 24;

  // Minimal Hero Card in Center
  const heroW = width - padX * 2;
  const heroH = footerY - curY - 20;
  drawWhiteTealCard({ ctx, x: padX, y: curY, w: heroW, h: heroH, radius: 20 });

  const heroImg = (post?.uploadedImage && typeof post.uploadedImage === 'object' && post.uploadedImage.width)
    ? post.uploadedImage
    : (topicImg && topicImg.width ? topicImg : null);

  if (heroImg) {
    ctx.save();
    ctx.beginPath();
    drawRoundRect(ctx, padX + 12, curY + 12, heroW - 24, heroH - 24, 16);
    ctx.clip();
    const img = heroImg;
    const scale = Math.max((heroW - 24) / img.width, (heroH - 24) / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, padX + 12 + (heroW - 24 - iw) / 2, curY + 12 + (heroH - 24 - ih) / 2, iw, ih);
    ctx.restore();
  } else {
    // Vector Product Feature Points inside card
    const feats = (features && features.length > 0)
      ? features.slice(0, 4)
      : (Array.isArray(post?.keyPoints) && post.keyPoints.length > 0
        ? post.keyPoints.slice(0, 3).map((p) => {
            if (typeof p === 'object' && p !== null) return { title: p.title || '', desc: p.desc || '' };
            const s = String(p).trim();
            const ci = s.search(/[:–—]/);
            return ci > 0 ? { title: s.slice(0, ci).trim(), desc: s.slice(ci + 1).trim() } : { title: s, desc: '' };
          })
        : []);
    if (feats.length > 0) {
      const fCount = feats.length;
      const colW = Math.round((heroW - 36 - (12 * (fCount - 1))) / fCount);

      feats.forEach((f, idx) => {
        const fx = padX + 18 + (idx * (colW + 12));
        drawRoundRect(ctx, fx, curY + 24, colW, heroH - 48, 14);
        ctx.fillStyle = hasBg ? 'rgba(0, 128, 128, 0.35)' : TEAL_BG_TINT;
        ctx.fill();
        if (hasBg) {
          ctx.strokeStyle = '#2DD4BF';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        drawCheckmarkIcon(ctx, fx + 24, curY + 54, 28, hasBg ? '#2DD4BF' : TEAL_PRIMARY);

        ctx.font = '900 20px "Outfit", sans-serif';
        ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
        if (hasBg) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
          ctx.shadowBlur = 6;
        }
        ctx.textAlign = 'left';
        const cleanTitle = truncateToWidth(ctx, f.title || '', colW - 80);
        ctx.fillText(cleanTitle, fx + 64, curY + 60);
        ctx.shadowBlur = 0;

        if (f.desc) {
          ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = hasBg ? '#CBD5E1' : TEXT_MUTED;
          const cleanDesc = truncateToWidth(ctx, f.desc, colW - 80);
          ctx.fillText(cleanDesc, fx + 64, curY + 92);
        }
      });
    } else if (post?.description) {
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = hasBg ? '#FFFFFF' : TEXT_DARK;
      ctx.textAlign = 'center';
      let dy = curY + 64;
      wrapText(ctx, post.description, heroW - 80).slice(0, 4).forEach(line => {
        ctx.fillText(line, width / 2, dy);
        dy += 28;
      });
      ctx.textAlign = 'left';
    }
  }
}
