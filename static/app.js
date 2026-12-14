/**
 * InfiniteTech AI — Reusable Professional Poster Template System
 * Core Client Application (Multi-Platform Presets & Pollinations AI Studio)
 */

// Application State
const state = {
  templates: [],
  presets: [],
  currentTemplateId: "corporate_services",
  currentPresetId: "instagram_portrait",
  aspectRatio: "4:5",
  presetWidth: 1080,
  presetHeight: 1350,
  zoomScale: 0.52,
  heroImageDataUri: null,
  activeKeyword: {
    keyword_id: "KW00001",
    keyword_text: "custom software development services",
    cluster_name: "Enterprise Architecture",
    avg_monthly_searches: 2400,
    commercial_intent_score: 5.0,
    bid_low_range: 14.50,
    bid_high_range: 48.20,
    searcher_persona: "Enterprise CTO / VP Engineering",
    business_problem: "Legacy architecture bottlenecks and custom software scalability"
  },
  content: {
    campaign_label: "STRATEGIC TECH INITIATIVE • 2026",
    header: "ENTERPRISE ARCHITECTURE",
    title: "THE RIGHT SOFTWARE MOVE IN 2026?",
    description: "Modernize legacy workflows with dedicated engineering squads, zero architectural debt, and verified 99.99% uptime.",
    bullet_points: [
      "Custom Microservices Architecture",
      "99.99% Mission-Critical Uptime",
      "Automated CI/CD & Governance Pipeline"
    ],
    call_to_action: "Explore The Program"
  },
  previewDebounceTimer: null
};

// DOM Elements
const elements = {
  templatesGrid: document.getElementById("templatesGrid"),
  selectedTemplateLabel: document.getElementById("selectedTemplateLabel"),
  activeKeywordCard: document.getElementById("activeKeywordCard"),
  keywordSearchInput: document.getElementById("keywordSearchInput"),
  clusterSelect: document.getElementById("clusterSelect"),
  btnQuickFillSample: document.getElementById("btnQuickFillSample"),
  kwIdDisplay: document.getElementById("kwIdDisplay"),
  kwTextDisplay: document.getElementById("kwTextDisplay"),
  kwClusterDisplay: document.getElementById("kwClusterDisplay"),
  kwSearchVolumeDisplay: document.getElementById("kwSearchVolumeDisplay"),
  kwIntentScoreDisplay: document.getElementById("kwIntentScoreDisplay"),
  kwBidRangeDisplay: document.getElementById("kwBidRangeDisplay"),
  btnExpandIntents: document.getElementById("btnExpandIntents"),
  intentsContainer: document.getElementById("intentsContainer"),
  intentsList: document.getElementById("intentsList"),
  intentsCount: document.getElementById("intentsCount"),
  btnCloseIntents: document.getElementById("btnCloseIntents"),

  // Platform Presets (Phase 4)
  presetsButtonsGrid: document.getElementById("presetsButtonsGrid"),
  currentPresetNameDisplay: document.getElementById("currentPresetNameDisplay"),

  // Form inputs
  inputCampaignLabel: document.getElementById("inputCampaignLabel"),
  inputHeader: document.getElementById("inputHeader"),
  inputTitle: document.getElementById("inputTitle"),
  inputDescription: document.getElementById("inputDescription"),
  bulletsListContainer: document.getElementById("bulletsListContainer"),
  btnAddBullet: document.getElementById("btnAddBullet"),
  bulletsCountDisplay: document.getElementById("bulletsCountDisplay"),
  inputCta: document.getElementById("inputCta"),
  btnResetToDefaults: document.getElementById("btnResetToDefaults"),

  // Counters & Badges
  counterCampaignLabel: document.getElementById("counterCampaignLabel"),
  counterHeader: document.getElementById("counterHeader"),
  counterTitle: document.getElementById("counterTitle"),
  badgeTitleOverflow: document.getElementById("badgeTitleOverflow"),
  feedbackTitle: document.getElementById("feedbackTitle"),
  counterDescription: document.getElementById("counterDescription"),
  badgeDescOverflow: document.getElementById("badgeDescOverflow"),
  feedbackDescription: document.getElementById("feedbackDescription"),
  counterCta: document.getElementById("counterCta"),
  badgeCtaOverflow: document.getElementById("badgeCtaOverflow"),

  // Pollinations AI
  pollinationsModelSelect: document.getElementById("pollinationsModelSelect"),
  inputPollinationsPrompt: document.getElementById("inputPollinationsPrompt"),
  btnAutoComposePrompt: document.getElementById("btnAutoComposePrompt"),
  btnGenerateAiImage: document.getElementById("btnGenerateAiImage"),
  inputFileUpload: document.getElementById("inputFileUpload"),
  btnResetToLocalHero: document.getElementById("btnResetToLocalHero"),
  pollinationsStatusBadge: document.getElementById("pollinationsStatusBadge"),

  // Canvas
  posterFrameWrapper: document.getElementById("posterFrameWrapper"),
  posterPreviewIframe: document.getElementById("posterPreviewIframe"),
  canvasStage: document.getElementById("canvasStage"),
  zoomLevelDisplay: document.getElementById("zoomLevelDisplay"),
  btnZoomIn: document.getElementById("btnZoomIn"),
  btnZoomOut: document.getElementById("btnZoomOut"),
  btnZoomFit: document.getElementById("btnZoomFit"),
  exportSpecsDisplay: document.getElementById("exportSpecsDisplay"),

  // Actions
  btnExportPoster: document.getElementById("btnExportPoster"),
  btnHeaderExport: document.getElementById("btnHeaderExport"),
  btnOpenNewTab: document.getElementById("btnOpenNewTab"),
  loadingOverlay: document.getElementById("loadingOverlay"),
  loadingText: document.getElementById("loadingText"),
  toastContainer: document.getElementById("toastContainer"),
  renderedGalleryGrid: document.getElementById("renderedGalleryGrid")
};

// Initialize Application
document.addEventListener("DOMContentLoaded", async () => {
  setupEventListeners();
  populateFormFromState();
  await loadTemplates();
  await loadPresets();
  await loadClusters();
  await loadPollinationsModels();
  adjustCanvasScale();
  updateLivePreview();
  renderInitialGallery();
});

// Setup Event Listeners
function setupEventListeners() {
  // Form input changes with live preview
  elements.inputCampaignLabel.addEventListener("input", (e) => {
    state.content.campaign_label = e.target.value;
    updateCounter(elements.counterCampaignLabel, e.target.value.length, 64);
    scheduleLivePreview();
  });

  elements.inputHeader.addEventListener("input", (e) => {
    state.content.header = e.target.value;
    updateCounter(elements.counterHeader, e.target.value.length, 128);
    scheduleLivePreview();
  });

  elements.inputTitle.addEventListener("input", (e) => {
    state.content.title = e.target.value;
    validateTitleOverflow(e.target.value);
    scheduleLivePreview();
  });

  elements.inputDescription.addEventListener("input", (e) => {
    state.content.description = e.target.value;
    validateDescriptionOverflow(e.target.value);
    scheduleLivePreview();
  });

  elements.inputCta.addEventListener("input", (e) => {
    state.content.call_to_action = e.target.value;
    updateCounter(elements.counterCta, e.target.value.length, 128);
    scheduleLivePreview();
  });

  // Bullets
  elements.btnAddBullet.addEventListener("click", () => {
    if (state.content.bullet_points.length < 5) {
      state.content.bullet_points.push("Enterprise SLA & Guaranteed Scalability");
      renderBulletsList();
      scheduleLivePreview();
    }
  });

  // Zoom Controls
  elements.btnZoomIn.addEventListener("click", () => setZoom(state.zoomScale + 0.05));
  elements.btnZoomOut.addEventListener("click", () => setZoom(state.zoomScale - 0.05));
  elements.btnZoomFit.addEventListener("click", () => adjustCanvasScale());

  // Search & Clusters
  let searchTimer;
  elements.keywordSearchInput.addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => searchKeywords(e.target.value), 300);
  });

  elements.clusterSelect.addEventListener("change", (e) => {
    searchKeywords(elements.keywordSearchInput.value, e.target.value);
  });

  // Quick fill sample
  elements.btnQuickFillSample.addEventListener("click", () => loadRandomCommercialKeyword());

  // Expand Intents
  elements.btnExpandIntents.addEventListener("click", () => expandIntentsForCurrentKeyword());
  elements.btnCloseIntents.addEventListener("click", () => {
    elements.intentsContainer.style.display = "none";
  });

  // Pollinations AI Visual Studio Actions
  elements.btnAutoComposePrompt.addEventListener("click", () => {
    const topic = state.content.title || state.activeKeyword.keyword_text;
    elements.inputPollinationsPrompt.value = `${topic}, cinematic enterprise software studio, clean ambient lighting, textless negative space for copy`;
    showToast("Composed visual prompt for current topic", "success");
  });

  elements.btnGenerateAiImage.addEventListener("click", () => generatePollinationsVisual());

  elements.inputFileUpload.addEventListener("change", (e) => handleImageUpload(e));

  elements.btnResetToLocalHero.addEventListener("click", () => {
    state.heroImageDataUri = null;
    elements.pollinationsStatusBadge.textContent = "Local Asset Active";
    elements.pollinationsStatusBadge.style.color = "var(--brand-teal)";
    updateLivePreview();
    showToast("Reset to default curated enterprise visual", "success");
  });

  // Reset to Defaults
  elements.btnResetToDefaults.addEventListener("click", () => resetFormToDefaultSample());

  // Export Buttons
  elements.btnExportPoster.addEventListener("click", () => exportPosterPNG());
  elements.btnHeaderExport.addEventListener("click", () => exportPosterPNG());
  elements.btnOpenNewTab.addEventListener("click", () => openPreviewInNewTab());

  // Window resize
  window.addEventListener("resize", () => adjustCanvasScale());
}

// Load 5 Fixed Templates
async function loadTemplates() {
  try {
    const res = await fetch("/api/templates");
    const data = await res.json();
    state.templates = data.templates;
    renderTemplatesGrid();
  } catch (err) {
    console.error("Failed to load templates:", err);
    showToast("Error loading template catalog", "error");
  }
}

// Render Templates Grid
function renderTemplatesGrid() {
  elements.templatesGrid.innerHTML = "";

  state.templates.forEach((tpl) => {
    const card = document.createElement("div");
    card.className = `template-card ${tpl.id === state.currentTemplateId ? "active" : ""}`;
    card.id = `tpl-card-${tpl.id}`;

    card.innerHTML = `
      <div class="template-thumbnail-wrapper">
        <img src="${tpl.thumbnail_url}" alt="${tpl.name} Thumbnail" class="template-thumbnail" />
      </div>
      <div class="template-card-content">
        <div class="template-meta-row">
          <span class="template-category-tag">${tpl.category}</span>
        </div>
        <h3 class="template-name">${tpl.name}</h3>
        <p class="template-desc">${tpl.intended_use}</p>
        <div class="template-best-for">
          <strong>Best For:</strong> ${tpl.best_for}
        </div>
      </div>
    `;

    card.addEventListener("click", () => {
      selectTemplate(tpl.id);
    });

    elements.templatesGrid.appendChild(card);
  });
}

// Select Template (Preserves entered user content!)
function selectTemplate(templateId) {
  state.currentTemplateId = templateId;

  document.querySelectorAll(".template-card").forEach((c) => c.classList.remove("active"));
  const activeCard = document.getElementById(`tpl-card-${templateId}`);
  if (activeCard) activeCard.classList.add("active");

  const tpl = state.templates.find((t) => t.id === templateId);
  if (tpl) {
    elements.selectedTemplateLabel.textContent = tpl.name;
    showToast(`Selected Template: ${tpl.name}. Content preserved.`, "success");
  }

  updateLivePreview();
}

// Load Platform Presets (Phase 4)
async function loadPresets() {
  try {
    const res = await fetch("/api/presets");
    const data = await res.json();
    state.presets = data.presets;
    renderPresetsBar();
  } catch (err) {
    console.error("Failed to load presets:", err);
  }
}

function renderPresetsBar() {
  elements.presetsButtonsGrid.innerHTML = "";

  state.presets.forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `preset-btn ${preset.id === state.currentPresetId ? "active" : ""}`;
    btn.id = `preset-btn-${preset.id}`;
    btn.innerHTML = `
      <span>${preset.platform} ${preset.format_name}</span>
      <span class="preset-ratio-pill">${preset.aspect_ratio} (${preset.width}&times;${preset.height})</span>
    `;

    btn.addEventListener("click", () => {
      selectPreset(preset.id);
    });

    elements.presetsButtonsGrid.appendChild(btn);
  });
}

function selectPreset(presetId) {
  state.currentPresetId = presetId;
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return;

  state.aspectRatio = preset.aspect_ratio;
  state.presetWidth = preset.width;
  state.presetHeight = preset.height;

  document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
  const activeBtn = document.getElementById(`preset-btn-${presetId}`);
  if (activeBtn) activeBtn.classList.add("active");

  elements.currentPresetNameDisplay.textContent = `${preset.platform} ${preset.format_name} (${preset.width}×${preset.height} • ${preset.aspect_ratio})`;
  elements.exportSpecsDisplay.textContent = `${preset.width} × ${preset.height} px • ${preset.aspect_ratio} High-Res PNG`;

  elements.posterPreviewIframe.style.width = `${preset.width}px`;
  elements.posterPreviewIframe.style.height = `${preset.height}px`;

  adjustCanvasScale();
  updateLivePreview();
  showToast(`Switched format to ${preset.platform} ${preset.format_name}`, "success");
}

// Load Clusters
async function loadClusters() {
  try {
    const res = await fetch("/api/clusters");
    const data = await res.json();
    data.clusters.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.cluster_name;
      opt.textContent = `${c.cluster_name} (${c.keyword_count} commercial)`;
      elements.clusterSelect.appendChild(opt);
    });
  } catch (err) {
    console.error("Failed to load clusters:", err);
  }
}

// Search Keywords
async function searchKeywords(query = "", cluster = "") {
  try {
    let url = `/api/keywords?limit=10`;
    if (query) url += `&search=${encodeURIComponent(query)}`;
    if (cluster) url += `&cluster=${encodeURIComponent(cluster)}`;

    const res = await fetch(url);
    const data = await res.json();
    if (data.keywords && data.keywords.length > 0) {
      setActiveKeyword(data.keywords[0]);
    } else {
      showToast("No commercial keywords matched filter", "error");
    }
  } catch (err) {
    console.error("Search error:", err);
  }
}

function setActiveKeyword(kw) {
  state.activeKeyword = kw;
  elements.kwIdDisplay.textContent = kw.keyword_id;
  elements.kwTextDisplay.textContent = kw.keyword_text;
  elements.kwClusterDisplay.textContent = `Cluster: ${kw.cluster_name}`;
  elements.kwSearchVolumeDisplay.textContent = `${(kw.avg_monthly_searches || 1200).toLocaleString()} / mo`;
  elements.kwIntentScoreDisplay.textContent = `${(kw.commercial_intent_score || 5.0).toFixed(1)} / 5.0`;

  const low = kw.bid_low_range ? `$${kw.bid_low_range.toFixed(2)}` : "$12.00";
  const high = kw.bid_high_range ? `$${kw.bid_high_range.toFixed(2)}` : "$45.00";
  elements.kwBidRangeDisplay.textContent = `${low} - ${high}`;
  elements.intentsContainer.style.display = "none";
}

async function loadRandomCommercialKeyword() {
  try {
    const res = await fetch("/api/keywords?limit=50");
    const data = await res.json();
    if (data.keywords && data.keywords.length > 0) {
      const randomKw = data.keywords[Math.floor(Math.random() * data.keywords.length)];
      setActiveKeyword(randomKw);
      showToast(`Loaded commercial keyword: ${randomKw.keyword_id}`, "success");
    }
  } catch (err) {
    console.error("Error loading sample keyword:", err);
  }
}

async function expandIntentsForCurrentKeyword() {
  showLoading("Expanding search intents (20+ validated, deduplicated)...");
  try {
    const kwId = state.activeKeyword.keyword_id;
    const res = await fetch(`/api/keywords/${kwId}/intents`);
    const data = await res.json();

    elements.intentsCount.textContent = data.total_intents;
    elements.intentsList.innerHTML = "";

    data.intents.forEach((intent) => {
      const card = document.createElement("div");
      card.className = "intent-card";
      card.innerHTML = `
        <div class="intent-phrase">${intent.intent_phrase}</div>
        <div class="intent-tags-row">
          <span class="intent-tag stage">${intent.buying_stage}</span>
          <span class="intent-tag">${intent.intent_category}</span>
          <span class="intent-tag">${intent.marketing_angle}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        applyIntentToPoster(intent);
      });

      elements.intentsList.appendChild(card);
    });

    elements.intentsContainer.style.display = "flex";
    hideLoading();
    showToast(`Expanded ${data.total_intents} verified search intents!`, "success");
  } catch (err) {
    hideLoading();
    console.error("Failed to expand intents:", err);
    showToast("Error expanding search intents", "error");
  }
}

function applyIntentToPoster(intent) {
  state.content.title = intent.intent_phrase.toUpperCase();
  state.content.header = intent.intent_category.toUpperCase();
  state.content.description = intent.audience_need || state.content.description;

  if (intent.marketing_angle === "Pain point") {
    state.content.bullet_points = [
      "Eliminate System Bottlenecks",
      "Zero Technical Architecture Debt",
      "Unified Enterprise Governance"
    ];
  } else if (intent.marketing_angle === "Scale") {
    state.content.bullet_points = [
      "High-Throughput Microservices",
      "Sub-Millisecond Execution Times",
      "Enterprise SLA & High Availability"
    ];
  }

  populateFormFromState();
  elements.intentsContainer.style.display = "none";
  updateLivePreview();
  showToast("Poster copy updated from search intent!", "success");
}

// Load Pollinations Models
async function loadPollinationsModels() {
  try {
    const res = await fetch("/api/pollinations/models");
    const data = await res.json();
    if (data.models && data.models.length > 0) {
      elements.pollinationsModelSelect.innerHTML = "";
      data.models.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.name;
        const price = m.pricing ? `${m.pricing.completionImageTokens || ''} ${m.pricing.currency || 'pollen'}` : "Standard";
        opt.textContent = `${m.title} • ${price} (${m.publisher || 'Pollinations'})`;
        elements.pollinationsModelSelect.appendChild(opt);
      });
    }
  } catch (err) {
    console.error("Failed to load Pollinations models:", err);
  }
}

// Generate Image with Pollinations AI
async function generatePollinationsVisual() {
  let prompt = elements.inputPollinationsPrompt.value.trim();
  if (!prompt) {
    const topic = state.content.title || state.activeKeyword.keyword_text;
    prompt = `${topic}, cinematic enterprise software studio, clean ambient lighting, textless negative space for copy`;
    elements.inputPollinationsPrompt.value = prompt;
  }

  const model = elements.pollinationsModelSelect.value;
  showLoading(`Generating AI visual with ${model.split("/").pop()}...`);

  try {
    const payload = {
      prompt: prompt,
      model: model,
      width: state.presetWidth,
      height: state.presetHeight,
      template_id: state.currentTemplateId,
      aspect_ratio: state.aspectRatio
    };

    const res = await fetch("/api/pollinations/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    hideLoading();

    state.heroImageDataUri = data.image_url;
    if (data.status === "fallback_success") {
      elements.pollinationsStatusBadge.textContent = "Local Fallback Active";
      elements.pollinationsStatusBadge.style.color = "#f59e0b";
      showToast("Online generation unavailable; retaining local verified asset.", "warning");
    } else {
      elements.pollinationsStatusBadge.textContent = `AI Asset Active (${data.model.split("/").pop()})`;
      elements.pollinationsStatusBadge.style.color = "#10b981";
      showToast(`AI visual generated successfully (${data.cost_estimate || 'completed'})!`, "success");
    }

    updateLivePreview();
  } catch (err) {
    hideLoading();
    console.error("AI Image Generation Error:", err);
    showToast(`Generation failed: ${err.message}. Retaining local verified asset.`, "error");
  }
}

// Handle Custom Image Upload
async function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  showLoading("Uploading custom image asset...");
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await fetch("/api/upload-image", {
      method: "POST",
      body: formData
    });

    const data = await res.json();
    hideLoading();

    state.heroImageDataUri = data.image_url;
    elements.pollinationsStatusBadge.textContent = "Custom Upload Active";
    elements.pollinationsStatusBadge.style.color = "#38bdf8";

    updateLivePreview();
    showToast("Custom image uploaded and applied to poster!", "success");
  } catch (err) {
    hideLoading();
    console.error("Upload error:", err);
    showToast("Failed to upload image", "error");
  }
}

// Populate Form Inputs
function populateFormFromState() {
  elements.inputCampaignLabel.value = state.content.campaign_label;
  elements.inputHeader.value = state.content.header;
  elements.inputTitle.value = state.content.title;
  elements.inputDescription.value = state.content.description;
  elements.inputCta.value = state.content.call_to_action;

  updateCounter(elements.counterCampaignLabel, state.content.campaign_label.length, 64);
  updateCounter(elements.counterHeader, state.content.header.length, 128);
  validateTitleOverflow(state.content.title);
  validateDescriptionOverflow(state.content.description);
  updateCounter(elements.counterCta, state.content.call_to_action.length, 128);

  renderBulletsList();
}

function renderBulletsList() {
  elements.bulletsListContainer.innerHTML = "";
  elements.bulletsCountDisplay.textContent = `${state.content.bullet_points.length} / 5 Bullets`;

  state.content.bullet_points.forEach((bullet, index) => {
    const row = document.createElement("div");
    row.className = "bullet-row";
    row.innerHTML = `
      <div class="bullet-num">0${index + 1}</div>
      <input type="text" class="form-input bullet-input" value="${escapeHtml(bullet)}" maxlength="100" />
      ${state.content.bullet_points.length > 2 ? `
        <button type="button" class="btn-remove-bullet" title="Remove point">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      ` : ""}
    `;

    const input = row.querySelector(".bullet-input");
    input.addEventListener("input", (e) => {
      state.content.bullet_points[index] = e.target.value;
      scheduleLivePreview();
    });

    const removeBtn = row.querySelector(".btn-remove-bullet");
    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        state.content.bullet_points.splice(index, 1);
        renderBulletsList();
        scheduleLivePreview();
      });
    }

    elements.bulletsListContainer.appendChild(row);
  });
}

function validateTitleOverflow(text) {
  const len = text.length;
  updateCounter(elements.counterTitle, len, 256);

  if (len === 0) {
    elements.badgeTitleOverflow.className = "overflow-badge badge-red";
    elements.badgeTitleOverflow.textContent = "Required";
    elements.feedbackTitle.textContent = "Headline cannot be empty.";
  } else if (len <= 55) {
    elements.badgeTitleOverflow.className = "overflow-badge badge-green";
    elements.badgeTitleOverflow.textContent = "Optimal Fit";
    elements.feedbackTitle.textContent = "Strong visual impact on mobile social feeds.";
  } else if (len <= 100) {
    elements.badgeTitleOverflow.className = "overflow-badge badge-yellow";
    elements.badgeTitleOverflow.textContent = "Acceptable";
    elements.feedbackTitle.textContent = "Text auto-scales down slightly to preserve breathing space.";
  } else {
    elements.badgeTitleOverflow.className = "overflow-badge badge-red";
    elements.badgeTitleOverflow.textContent = "High Density";
    elements.feedbackTitle.textContent = "Warning: Consider shortening headline for social clarity.";
  }
}

function validateDescriptionOverflow(text) {
  const len = text.length;
  updateCounter(elements.counterDescription, len, 500);

  if (len <= 140) {
    elements.badgeDescOverflow.className = "overflow-badge badge-green";
    elements.badgeDescOverflow.textContent = "Optimal Fit";
    elements.feedbackDescription.textContent = "Punchy social creative line length.";
  } else if (len <= 240) {
    elements.badgeDescOverflow.className = "overflow-badge badge-yellow";
    elements.badgeDescOverflow.textContent = "Moderate";
    elements.feedbackDescription.textContent = "Balanced whitespace across formats.";
  } else {
    elements.badgeDescOverflow.className = "overflow-badge badge-red";
    elements.badgeDescOverflow.textContent = "Dense Copy";
    elements.feedbackDescription.textContent = "Dense text may crowd supporting visual elements.";
  }
}

function updateCounter(el, current, max) {
  el.textContent = `${current} / ${max}`;
}

// Canvas Scaling
function adjustCanvasScale() {
  const stageWidth = elements.canvasStage.clientWidth - 48;
  const baseWidth = state.presetWidth || 1080;
  let targetScale = stageWidth / baseWidth;
  if (targetScale > 0.65) targetScale = 0.65;
  if (targetScale < 0.20) targetScale = 0.20;

  setZoom(targetScale);
}

function setZoom(scale) {
  state.zoomScale = Math.max(0.18, Math.min(1.0, scale));
  elements.posterFrameWrapper.style.transform = `scale(${state.zoomScale})`;
  elements.zoomLevelDisplay.textContent = `${Math.round(state.zoomScale * 100)}%`;

  const w = state.presetWidth || 1080;
  const h = state.presetHeight || 1350;
  elements.posterFrameWrapper.style.width = `${w}px`;
  elements.posterFrameWrapper.style.height = `${h}px`;
  elements.canvasStage.style.minHeight = `${h * state.zoomScale + 50}px`;
}

function scheduleLivePreview() {
  clearTimeout(state.previewDebounceTimer);
  state.previewDebounceTimer = setTimeout(updateLivePreview, 120);
}

async function updateLivePreview() {
  const payload = {
    template_id: state.currentTemplateId,
    keyword_id: state.activeKeyword.keyword_id,
    header: state.content.header || "ENTERPRISE ARCHITECTURE",
    title: state.content.title || "InfiniteTech AI Platform",
    description: state.content.description || "Production-ready enterprise engineering.",
    bullet_points: state.content.bullet_points,
    call_to_action: state.content.call_to_action || "Learn More",
    aspect_ratio: state.aspectRatio,
    platform_preset_id: state.currentPresetId,
    campaign_label: state.content.campaign_label,
    hero_image_data_uri: state.heroImageDataUri
  };

  try {
    const res = await fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const html = await res.text();
      const iframeDoc = elements.posterPreviewIframe.contentDocument || elements.posterPreviewIframe.contentWindow.document;
      iframeDoc.open();
      iframeDoc.write(html);
      iframeDoc.close();
    } else {
      const err = await res.json().catch(() => ({}));
      console.error("Failed to update live preview:", err);
      showToast(`Preview render error: ${err.detail || 'Image or template error'}`, "error");
    }
  } catch (err) {
    console.error("Failed to update live preview:", err);
  }
}

async function exportPosterPNG() {
  showLoading(`Rendering high-resolution ${state.presetWidth}×${state.presetHeight} poster with Headless Chrome...`);

  const payload = {
    template_id: state.currentTemplateId,
    keyword_id: state.activeKeyword.keyword_id,
    header: state.content.header,
    title: state.content.title,
    description: state.content.description,
    bullet_points: state.content.bullet_points,
    call_to_action: state.content.call_to_action,
    aspect_ratio: state.aspectRatio,
    platform_preset_id: state.currentPresetId,
    campaign_label: state.content.campaign_label,
    hero_image_data_uri: state.heroImageDataUri
  };

  try {
    const res = await fetch("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Rendering failed");
    }

    const data = await res.json();
    hideLoading();

    const downloadLink = document.createElement("a");
    downloadLink.href = data.download_url;
    downloadLink.download = data.filename;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    showToast(`Poster generated successfully: ${data.filename}`, "success");

    addRenderedCardToGallery({
      title: `${state.content.title} (${data.aspect_ratio})`,
      template: state.currentTemplateId,
      url: data.download_url
    });

  } catch (err) {
    hideLoading();
    console.error("Export error:", err);
    showToast(`Export failed: ${err.message}`, "error");
  }
}

function openPreviewInNewTab() {
  const iframeDoc = elements.posterPreviewIframe.contentDocument;
  if (iframeDoc) {
    const newTab = window.open();
    newTab.document.write(iframeDoc.documentElement.outerHTML);
    newTab.document.close();
  }
}

function resetFormToDefaultSample() {
  state.content = {
    campaign_label: "STRATEGIC TECH INITIATIVE • 2026",
    header: "ENTERPRISE ARCHITECTURE",
    title: "THE RIGHT SOFTWARE MOVE IN 2026?",
    description: "Modernize legacy workflows with dedicated engineering squads, zero architectural debt, and verified 99.99% uptime.",
    bullet_points: [
      "Custom Microservices Architecture",
      "99.99% Mission-Critical Uptime",
      "Automated CI/CD & Governance Pipeline"
    ],
    call_to_action: "Explore The Program"
  };
  populateFormFromState();
  updateLivePreview();
  showToast("Form reset to default sample copy", "success");
}

function renderInitialGallery() {
  const sampleRenders = [
    { title: "Corporate Services (4:5)", template: "corporate_services", url: "/output_posters/KW00001_corporate_services_4x5_28660f7a.png" },
    { title: "Educational & Informational (1:1)", template: "educational_informational", url: "/output_posters/KW00001_educational_informational_1x1_66353439.png" },
    { title: "Product Promotion (9:16 Story)", template: "product_promotion", url: "/output_posters/KW00001_product_promotion_9x16_3be33fa0.png" },
    { title: "Problem & Solution (16:9 Landscape)", template: "problem_solution", url: "/output_posters/KW00001_problem_solution_16x9_24ed3334.png" },
    { title: "Announcements & Campaigns (1.91:1)", template: "announcements_campaigns", url: "/output_posters/KW00001_announcements_campaigns_1.91x1_807d5805.png" }
  ];

  sampleRenders.forEach(addRenderedCardToGallery);
}

function addRenderedCardToGallery(item) {
  const card = document.createElement("div");
  card.className = "gallery-card";
  card.innerHTML = `
    <div class="gallery-img-wrap">
      <img src="${item.url}" alt="${item.title}" class="gallery-img" loading="lazy" />
    </div>
    <div class="gallery-info">
      <span class="gallery-title">${item.title}</span>
      <span class="gallery-tag">${item.template}</span>
    </div>
  `;
  elements.renderedGalleryGrid.prepend(card);
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
    <span>${message}</span>
  `;
  elements.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function showLoading(msg) {
  elements.loadingText.textContent = msg;
  elements.loadingOverlay.style.display = "flex";
}

function hideLoading() {
  elements.loadingOverlay.style.display = "none";
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
