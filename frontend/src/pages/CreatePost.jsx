import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, ArrowRight, X } from 'lucide-react';
import TopicInput from '../components/TopicInput';
import ContentEditor from '../components/ContentEditor';
import ImagePreview from '../components/ImagePreview';
import ImageControls from '../components/ImageControls';
import PublishToPlatformsPanel from '../components/PublishToPlatformsPanel';
import { generatePostContent, generateMatchingDescription, buildContextualImagePrompt, generateSmartCategoryContent } from '../services/contentGenerator';
import { groqService } from '../services/groqService';
import { pollinationsService } from '../services/pollinationsService';
import { ollamaService } from '../services/ollamaService';
import { storageService } from '../services/storageService';
import { renderPostToCanvas } from '../services/imageRenderer';
import { DESIGN_STYLES, VALID_TEMPLATE_IDS } from '../utils/designTemplates';
import { POST_CATEGORIES, getCategoryById, detectCategoryFromTopic } from '../utils/categories';
import { TEMPLATE_DEFAULT_CONTENT } from '../utils/templateDefaultContent';
import { pickImageForTopic, getLocalImagesForTopic, findMatchingFolder } from '../utils/localAiImages';
import { adaptContentToTemplate, synthesizeFromKeyword, extractCoreTopic, deriveDynamicSectionHeading, detectTopicDomain } from '../services/dynamicTemplateAdapter';
import { backendApi } from '../services/backendApi';
import { resolveServiceIllustrationUrl } from '../services/renderers/servicesFixedRenderer';
import { resolveSignaturePhotoUrl, buildSignatureServiceSection } from '../services/renderers/signatureMarketingRenderer';
import { selectTopicPhoto, cyclePhotoInFolder, isValidRealPhotoUrl } from '../services/topicPhotoSelector';
import { extractVerifiedHiringFacts } from '../services/hiringBriefExtractor';
export { TEMPLATE_DEFAULT_CONTENT };

export const DEFAULT_UNIVERSAL_CONTENT = {
  category: 'services',
  styleId: 'signature-orange-1080',
  formatId: 'instagram-square',
  headline: 'AI DEVELOPMENT SERVICES',
  supportingHeading: 'WHAT CAN AI DO FOR YOUR BUSINESS?',
  tagline: 'WHAT CAN AI DO FOR YOUR BUSINESS?',
  serviceName: 'AI Development Services',
  points: [
    'AI-Powered Business Automation',
    'AI Chatbots & Virtual Assistants',
    'AI Inventory Optimization',
    'AI-Powered Analytics & Forecasting',
    'Custom AI Software Development',
    'Machine Learning & Predictive AI'
  ],
  deliverables: [
    'AI-Powered Business Automation',
    'AI Chatbots & Virtual Assistants',
    'AI Inventory Optimization',
    'AI-Powered Analytics & Forecasting',
    'Custom AI Software Development',
    'Machine Learning & Predictive AI'
  ],
  keyPoints: [
    'AI-Powered Business Automation',
    'AI Chatbots & Virtual Assistants',
    'AI Inventory Optimization',
    'AI-Powered Analytics & Forecasting',
    'Custom AI Software Development',
    'Machine Learning & Predictive AI'
  ],
  description: 'We build custom AI systems, intelligent automation workflows, and predictive solutions tailored to your business operations.',
  cta: 'GET A FREE QUOTE',
  quote: "DON'T JUST RUN A BUSINESS. BUILD AN INTELLIGENT ONE.",
  imageX: 0,
  imageY: 0,
  imageScale: 1,
  imageUrl: '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg'
};

const DEFAULT_HIRING_CONTENT = DEFAULT_UNIVERSAL_CONTENT;

export default function CreatePost({
  brand,
  appSettings,
  onShowToast,
  onNavigateToBulk,
  initialPostToEdit = null
}) {
  const [topic, setTopic] = useState('AI Development Services');
  const [mode, setMode] = useState('single');
  const [selectedCategory, setSelectedCategory] = useState(() => {
    return initialPostToEdit?.category || 'services';
  });
  const [selectedKeywordObj, setSelectedKeywordObj] = useState(null);
  const [clarificationState, setClarificationState] = useState(null);
  const [clarificationInput, setClarificationInput] = useState('');

  const handleSelectKeyword = async (kw) => {
    setSelectedKeywordObj(kw);
    const targetCat = 'services';
    setSelectedCategory(targetCat);

    // Fetch real expanded search intents from backend
    try {
      let intentsList = [];
      if (kw?.keyword_id) {
        const intentsRes = await backendApi.getKeywordIntents(kw.keyword_id);
        if (intentsRes && intentsRes.intents) {
          intentsList = intentsRes.intents;
        }
      }

      // Dynamically synthesize post from real database intelligence
      const dynamicPost = synthesizeFromKeyword(kw, brand, targetCat, 'services-fixed-1080', intentsList);
      if (dynamicPost) {
        setPost(dynamicPost);
        setTopic(dynamicPost.headline || kw.keyword_text);
        onShowToast?.({
          type: 'success',
          message: `Loaded real PostgreSQL intents for "${kw.keyword_text}"!`
        });
      }
    } catch (err) {
      console.warn('Could not synthesize from keyword intents:', err);
    }
  };
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [variationIndex, setVariationIndex] = useState(0);

  // Design state: strictly locked to Services — Fixed Master (1080 × 1080 px)
  const [styleId, setStyleId] = useState('signature-orange-1080');
  const [selectionMode, setSelectionMode] = useState('auto'); // 'auto' (LLM chooses) | 'manual' (user override)
  const [formatId, setFormatId] = useState('instagram-square');
  const [colorPaletteId, setColorPaletteId] = useState('brand');
  const [bgPattern, setBgPattern] = useState(null);
  const [iconType, setIconType] = useState('auto');
  const [isSaved, setIsSaved] = useState(false);

  // Active Post content state
  const [post, setPost] = useState(() => initialPostToEdit || DEFAULT_UNIVERSAL_CONTENT);
  const canvasRef = useRef(null);
  const generationReqIdRef = useRef(0);

  const stripHiringFields = (obj = {}) => {
    const cleaned = { ...obj };
    const hiringKeys = [
      'role', 'roleTitle', 'job_title', 'experience', 'fresherSalary', 'salary',
      'jobType', 'employment_type', 'workMode', 'work_mode', 'location',
      'techStack', 'required_skills', 'skills_source', 'skills_are_suggested',
      'responsibilities', 'qualifications', 'benefits', 'application_deadline',
      'requirements', 'hr_email', 'apply_heading', 'apply_prompt', 'apply_subject_note'
    ];
    for (const k of hiringKeys) delete cleaned[k];
    return cleaned;
  };

  // Category change handler with automatic template realignment and smart category content sync
  const handleCategoryChange = (newCatId) => {
    setSelectionMode('manual');
    setSelectedCategory(newCatId);
    const catObj = getCategoryById(newCatId);
    const currentStyle = newCatId === 'hiring'
      ? 'hiring-master-1080'
      : ((styleId === 'signature-orange-1080' || styleId === 'services-fixed-1080') ? styleId : 'signature-orange-1080');
    setStyleId(currentStyle);
    setFormatId('instagram-square');
    const nextTopic = (catObj?.sampleTopics && catObj.sampleTopics.length > 0)
      ? catObj.sampleTopics[0]
      : (newCatId === 'hiring' ? 'Hiring AI/ML Engineer' : 'AI Development Services');
    if (catObj?.sampleTopics && catObj.sampleTopics.length > 0) {
      setTopic(nextTopic);
    }

    if (newCatId === 'hiring') {
      const sampleBrief = nextTopic;
      const defaultEmail = brand?.hrEmail || 'hr@infinitetechai.com';
      const verified = extractVerifiedHiringFacts(sampleBrief, {
        brand,
        hr_email: post?.hr_email ?? defaultEmail,
        apply_heading: post?.apply_heading ?? 'HOW TO APPLY',
        apply_prompt: post?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.',
        apply_subject_note: post?.apply_subject_note ?? `Send your CV to ${post?.hr_email ?? defaultEmail} to apply.`
      });
      const hasUploaded = Boolean(post?.uploadedImage && isValidRealPhotoUrl(post.uploadedImage));
      const photoMatch = hasUploaded
        ? { matched: true, url: post.uploadedImage, folder: post.localFolder || null, index: post.localImageIndex ?? 0, total: post.localTotalImages ?? 0 }
        : selectTopicPhoto({
            topic: sampleBrief,
            category: 'hiring',
            post: verified,
            previousImageUrl: isValidRealPhotoUrl(post?.imageUrl) ? post.imageUrl : null
          });
      setPost({
        ...(post || DEFAULT_UNIVERSAL_CONTENT),
        ...verified,
        category: 'hiring',
        styleId: 'hiring-master-1080',
        formatId: 'instagram-square',
        uploadedImage: hasUploaded ? post.uploadedImage : null,
        imageUrl: photoMatch.url || (post?.imageUrl || null),
        localFolder: photoMatch.folder || null,
        localImageIndex: photoMatch.index ?? 0,
        localTotalImages: photoMatch.total ?? 0,
        photoMatchStatus: hasUploaded ? 'uploaded' : (photoMatch.matched ? 'matched' : 'unmatched'),
        imageX: hasUploaded ? (post?.imageX ?? 0) : 0,
        imageY: hasUploaded ? (post?.imageY ?? 0) : 0,
        imageScale: hasUploaded ? (post?.imageScale ?? 1) : 1
      });
    } else if (post) {
      const wasHiring = post.category === 'hiring' || post.styleId === 'hiring-master-1080' || Boolean(post.role || post.job_title);
      const baseClean = stripHiringFields(post);
      if (wasHiring) {
        baseClean.headline = nextTopic;
        baseClean.topic = nextTopic;
        baseClean.description = '';
        baseClean.deliverables = [];
        baseClean.points = [];
        baseClean.keyPoints = [];
        baseClean.cta = '';
      }
      const adapted = adaptContentToTemplate(baseClean, currentStyle, brand, selectedKeywordObj, newCatId);
      const cleanedAdapted = stripHiringFields(adapted);
      const hasUploaded = Boolean(post?.uploadedImage && isValidRealPhotoUrl(post.uploadedImage));
      let nextImageUrl = hasUploaded ? post.uploadedImage : cleanedAdapted.imageUrl;
      if (!hasUploaded && currentStyle === 'signature-orange-1080') {
        const match = selectTopicPhoto({
          topic: nextTopic,
          category: newCatId,
          post: cleanedAdapted,
          previousImageUrl: isValidRealPhotoUrl(cleanedAdapted.imageUrl) ? cleanedAdapted.imageUrl : null
        });
        nextImageUrl = match.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
      } else if (!hasUploaded && currentStyle === 'services-fixed-1080') {
        nextImageUrl = resolveServiceIllustrationUrl({ ...cleanedAdapted, imageUrl: '' }, cleanedAdapted.topic || cleanedAdapted.headline);
      }
      setPost({
        ...cleanedAdapted,
        category: newCatId,
        styleId: currentStyle,
        formatId: 'instagram-square',
        uploadedImage: hasUploaded ? post.uploadedImage : null,
        imageUrl: nextImageUrl,
        photoMatchStatus: hasUploaded ? 'uploaded' : cleanedAdapted.photoMatchStatus
      });
    } else {
      const activeHeadline = topic.trim() || nextTopic;
      setPost({
        ...DEFAULT_UNIVERSAL_CONTENT,
        category: newCatId,
        headline: activeHeadline,
        styleId: currentStyle,
        formatId: 'instagram-square'
      });
    }

    onShowToast?.({ type: 'info', message: `Switched to ${catObj?.label || 'Services'} layout.` });
  };

  // Template style selector (supports all 3 verified master templates without stale cross-category leakage)
  const handleSelectStyle = (newStyleId) => {
    setSelectionMode('manual');
    const validStyle = ['signature-orange-1080', 'services-fixed-1080', 'hiring-master-1080'].includes(newStyleId)
      ? newStyleId
      : (selectedCategory === 'hiring' ? 'hiring-master-1080' : 'signature-orange-1080');
    setStyleId(validStyle);
    setFormatId('instagram-square');
    setIsSaved(false);
    const targetCategory = validStyle === 'hiring-master-1080' ? 'hiring' : 'services';
    if (selectedCategory !== targetCategory) {
      setSelectedCategory(targetCategory);
    }
    setPost(prev => {
      if (!prev) return prev;
      if (validStyle === 'hiring-master-1080') {
        const briefText = prev.role || prev.topic || prev.headline || 'Hiring AI/ML Engineer';
        const isStillServicesDefault = /ai development services/i.test(briefText);
        const targetBrief = isStillServicesDefault ? 'Hiring AI/ML Engineer' : briefText;
        const defaultEmail = brand?.hrEmail || 'hr@infinitetechai.com';
        const verified = extractVerifiedHiringFacts(targetBrief, {
          ...(prev.category === 'hiring' ? prev : {}),
          brand,
          hr_email: prev?.hr_email ?? defaultEmail,
          apply_heading: prev?.apply_heading ?? 'HOW TO APPLY',
          apply_prompt: prev?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.',
          apply_subject_note: prev?.apply_subject_note ?? `Send your CV to ${prev?.hr_email ?? defaultEmail} to apply.`
        });
        if (prev.uploadedImage) {
          return { ...prev, ...verified, category: 'hiring', styleId: 'hiring-master-1080' };
        }
        const match = selectTopicPhoto({
          topic: targetBrief,
          category: 'hiring',
          post: verified,
          previousImageUrl: isValidRealPhotoUrl(prev.imageUrl) ? prev.imageUrl : null
        });
        return {
          ...prev,
          ...verified,
          category: 'hiring',
          styleId: 'hiring-master-1080',
          imageUrl: match.url || prev.imageUrl,
          localFolder: match.folder || prev.localFolder || null,
          localImageIndex: match.matched ? match.index : (prev.localImageIndex ?? 0),
          localTotalImages: match.matched ? match.total : (prev.localTotalImages ?? 0),
          photoMatchStatus: match.matched ? 'matched' : 'unmatched',
          imageX: 0,
          imageY: 0,
          imageScale: 1
        };
      }

      // Switching to a Services / Marketing template (signature-orange-1080 or services-fixed-1080)
      const wasHiring = prev.category === 'hiring' || prev.styleId === 'hiring-master-1080' || Boolean(prev.role || prev.job_title);
      const baseClean = stripHiringFields(prev);
      let nextServicesState = baseClean;
      if (wasHiring) {
        const svcTopic = 'AI Development Services';
        setTopic(svcTopic);
        baseClean.headline = svcTopic;
        baseClean.topic = svcTopic;
        baseClean.description = '';
        baseClean.deliverables = [];
        baseClean.points = [];
        baseClean.keyPoints = [];
        baseClean.cta = '';
        nextServicesState = stripHiringFields(adaptContentToTemplate(baseClean, validStyle, brand, selectedKeywordObj, 'services'));
      } else {
        const rawCta = String(baseClean.cta || '').trim();
        if (/\b(apply\s*now|send\s*(?:your\s*)?(?:cv|resume))\b/i.test(rawCta)) {
          nextServicesState.cta = 'GET A FREE QUOTE';
        }
      }

      if (prev.uploadedImage) {
        return {
          ...nextServicesState,
          category: 'services',
          styleId: validStyle
        };
      }

      if (validStyle === 'signature-orange-1080') {
        const match = selectTopicPhoto({
          topic: nextServicesState.topic || nextServicesState.headline || 'AI Development Services',
          category: 'services',
          post: nextServicesState,
          previousImageUrl: isValidRealPhotoUrl(nextServicesState.imageUrl) ? nextServicesState.imageUrl : null
        });
        const resolvedPhoto = match.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
        return {
          ...nextServicesState,
          category: 'services',
          styleId: validStyle,
          imageUrl: resolvedPhoto,
          localFolder: match.folder || nextServicesState.localFolder || null,
          localImageIndex: match.matched ? match.index : (nextServicesState.localImageIndex ?? 0),
          localTotalImages: match.matched ? match.total : (nextServicesState.localTotalImages ?? 0),
          photoMatchStatus: match.matched ? 'matched' : 'unmatched',
          imageX: match.matched ? 0 : (nextServicesState.imageX ?? 0),
          imageY: match.matched ? 0 : (nextServicesState.imageY ?? 0),
          imageScale: match.matched ? 1 : (nextServicesState.imageScale ?? 1)
        };
      }

      const nextImg = resolveServiceIllustrationUrl({ ...nextServicesState, imageUrl: '' }, nextServicesState.topic || nextServicesState.headline);
      return {
        ...nextServicesState,
        category: 'services',
        styleId: validStyle,
        imageUrl: nextImg
      };
    });
    const styleName = validStyle === 'hiring-master-1080'
      ? 'Hiring & Jobs — Master (Instagram Square)'
      : (validStyle === 'signature-orange-1080'
          ? 'Signature Marketing (Instagram Square)'
          : 'Services — Fixed Master (Instagram Square)');
    onShowToast?.({ type: 'info', message: `Active template: ${styleName} (1080 × 1080 px)` });
  };

  // Initialize with initial post when editing
  useEffect(() => {
    if (initialPostToEdit) {
      setPost(initialPostToEdit);
      setTopic(initialPostToEdit.topic || '');
      if (initialPostToEdit.category) setSelectedCategory(initialPostToEdit.category);
      if (initialPostToEdit.styleId) setStyleId(initialPostToEdit.styleId);
      if (initialPostToEdit.formatId) setFormatId(initialPostToEdit.formatId);
      if (initialPostToEdit.colorPaletteId) setColorPaletteId(initialPostToEdit.colorPaletteId);
      if (initialPostToEdit.iconType) setIconType(initialPostToEdit.iconType);
      setIsSaved(true);
    }
  }, [initialPostToEdit]);

  // Keep brand defaults in sync if changed, respecting current category
  useEffect(() => {
    if (!initialPostToEdit) {
      if (selectedCategory === 'hiring') {
        setStyleId('hiring-master-1080');
      }
      setFormatId('instagram-square');
    }
  }, [brand, selectedCategory]);

  // Image cycler for local images_AI folder
  const handleCycleTopicImage = (direction = 1) => {
    const match = cyclePhotoInFolder(post, direction);
    if (match && match.image?.url) {
      setPost(prev => ({
        ...prev,
        uploadedImage: null,
        imageUrl: match.image.url,
        localFolder: match.folder,
        localImageIndex: match.index,
        localTotalImages: match.total,
        photoMatchStatus: 'manual',
        imageX: 0,
        imageY: 0,
        imageScale: 1
      }));
      onShowToast?.({ type: 'info', message: `Photo: ${match.folder.label} (${match.index + 1}/${match.total})` });
    }
  };

  // Single post generation
  const handleGenerateSingle = async (overrideTopic = null) => {
    const rawInput = typeof overrideTopic === 'string' ? overrideTopic : topic;
    const inputTopic = rawInput.trim();
    if (!inputTopic) {
      onShowToast?.({ type: 'error', message: 'Please enter a brief or topic before generating.' });
      return;
    }
    const currentReqId = ++generationReqIdRef.current;
    setIsGenerating(true);
    setIsSaved(false);

    // 1. Authoritative Category & Selection Mode Resolution (Phase 8.5)
    let activeCategory = selectionMode === 'manual' ? (selectedCategory || 'knowledge') : (selectedCategory || 'knowledge');
    let activeStyleId = activeCategory === 'hiring'
      ? 'hiring-master-1080'
      : ((styleId === 'signature-orange-1080' || styleId === 'services-fixed-1080') ? styleId : 'signature-orange-1080');

    try {
      let generated = null;

      // 1. Primary path: Groq AI
      if (groqService.getApiKey()) {
        const isLikelyHeadline = inputTopic.trim().split(/\s+/).length >= 4;
        const groqRes = await groqService.generatePostAndImagePrompt(
          inputTopic,
          brand,
          isLikelyHeadline,
          selectionMode === 'manual' ? activeCategory : null,
          {},
          selectionMode,
          selectionMode === 'manual' ? activeStyleId : null
        );
        if (!groqRes.success) {
          console.warn('Groq generation error, falling back to template engine:', groqRes.error);
          onShowToast?.({
            type: 'warning',
            message: `Groq AI busy (${groqRes.error || 'Rate limited'}). Using offline template engine.`
          });
        } else if (groqRes.success && groqRes.data) {
          // Check if brief requires clarification (Phase 2.3)
          if (groqRes.data.requires_clarification) {
            setClarificationState({
              question: groqRes.data.clarification_question || 'Could you specify the exact topic or role for this poster?',
              detectedCategory: groqRes.data.detected_category,
              originalInput: inputTopic
            });
            onShowToast?.({
              type: 'info',
              message: groqRes.data.clarification_question || 'Please provide missing details to proceed.'
            });
            setIsGenerating(false);
            return;
          }

          // Unambiguous: clear clarification banner
          setClarificationState(null);

          if (selectionMode === 'auto') {
            const llmCat = groqRes.data.detected_category || groqRes.data.category;
            if (llmCat) {
              activeCategory = llmCat;
              setSelectedCategory(llmCat);
            }
            const llmTpl = groqRes.data.selected_template_id;
            if (llmTpl && VALID_TEMPLATE_IDS.has(llmTpl)) {
              activeStyleId = activeCategory === 'hiring'
                ? 'hiring-master-1080'
                : (llmTpl === 'hiring-master-1080' ? 'signature-orange-1080' : llmTpl);
            } else {
              activeStyleId = activeCategory === 'hiring' ? 'hiring-master-1080' : 'signature-orange-1080';
            }
            setStyleId(activeStyleId);
          }

          generated = {
            ...groqRes.data,
            category: activeCategory,
            selection_mode: selectionMode,
            model_used: groqRes.model_used || groqRes.data.model_used || null,
            _originalAiSnapshot: {
              headline: groqRes.data.headline,
              productName: groqRes.data.productName ?? null,
              features: groqRes.data.features ? JSON.parse(JSON.stringify(groqRes.data.features)) : [],
              keyPoints: groqRes.data.keyPoints ? [...groqRes.data.keyPoints] : [],
              role: groqRes.data.role ?? null,
              techStack: groqRes.data.techStack ? [...groqRes.data.techStack] : [],
              stages: groqRes.data.stages ? JSON.parse(JSON.stringify(groqRes.data.stages)) : [],
              cta: groqRes.data.cta || ''
            }
          };
          onShowToast?.({ type: 'success', message: `Synthesized with Groq (${generated.model_used || 'LLM'})!` });
        }
      }

      // 2. Check if Ollama AI is enabled (only when Groq is disabled)
      if (!generated && appSettings?.ollamaEnabled) {
        const ollamaRes = await ollamaService.generateContent(
          inputTopic,
          appSettings.ollamaModel,
          appSettings.ollamaUrl,
          brand
        );
        if (ollamaRes.success) {
          generated = { ...ollamaRes.data, category: activeCategory };
          onShowToast?.({ type: 'success', message: 'Generated via Ollama Local AI!' });
        }
      }

      // 3. Offline / no-LLM fallback template generator (only when neither Groq nor Ollama returned content)
      if (!generated) {
        const fallbackGen = generatePostContent(inputTopic, brand, variationIndex, activeCategory);
        if (fallbackGen.requires_clarification) {
          setClarificationState({
            question: fallbackGen.clarification_question,
            detectedCategory: fallbackGen.detected_category,
            originalInput: inputTopic
          });
          onShowToast?.({
            type: 'info',
            message: fallbackGen.clarification_question
          });
          setIsGenerating(false);
          return;
        }

        setClarificationState(null);
        const smartCat = generateSmartCategoryContent(
          fallbackGen.headline || inputTopic,
          activeCategory,
          brand,
          variationIndex,
          activeStyleId
        );
        generated = {
          ...smartCat,
          ...fallbackGen,
          category: activeCategory
        };
      }

      // Preserve user-uploaded photo across generations; otherwise defer to subject-aware photo selection below
      const previousValidPhoto = isValidRealPhotoUrl(post?.uploadedImage)
        ? post.uploadedImage
        : (isValidRealPhotoUrl(post?.imageUrl) ? post.imageUrl : null);

      if (post?.uploadedImage && isValidRealPhotoUrl(post.uploadedImage)) {
        generated.imageUrl = post.uploadedImage;
        generated.uploadedImage = post.uploadedImage;
        generated.photoMatchStatus = 'uploaded';
      }

      // Preserve user-controlled design and styling preferences
      if (post) {
        if (post.cardOpacity !== undefined) generated.cardOpacity = post.cardOpacity;
        if (post.cardStyle !== undefined) generated.cardStyle = post.cardStyle;
        if (post.bgOverlayOpacity !== undefined) generated.bgOverlayOpacity = post.bgOverlayOpacity;
        if (post.showBackgroundImage !== undefined) generated.showBackgroundImage = post.showBackgroundImage;
        if (post.imageX !== undefined) generated.imageX = post.imageX;
        if (post.imageY !== undefined) generated.imageY = post.imageY;
        if (post.imageScale !== undefined) generated.imageScale = post.imageScale;
        if (post.logoUrl) generated.logoUrl = post.logoUrl;
        if (post.showBrandingBadge !== undefined) generated.showBrandingBadge = post.showBrandingBadge;
      }

      // Development diagnostic trace (zero secret exposure)
      if (typeof window !== 'undefined' && (window.__POSTCRAFT_DEBUG__ || import.meta.env?.DEV)) {
        console.groupCollapsed('🛠️ [PostCraft Phase 6.2 Diagnostic] Pipeline Trace');
        console.log('1. user_topic:', inputTopic);
        console.log('2. selected_model:', generated.model_used || generated.source);
        console.log('3. generation_source:', generated.source || 'fallback');
        console.log('4. raw_groq_snapshot:', generated._originalAiSnapshot || '(non-groq)');
        console.log('5. final_headline:', generated.headline);
        console.log('6. final_section_heading:', generated.supportingHeading);
        console.log('7. final_content_points:', generated.deliverables || generated.points || generated.keyPoints);
        console.log('8. final_cta:', generated.cta);
        console.groupEnd();
      }

      if (currentReqId !== generationReqIdRef.current) {
        console.log('Discarding stale generation response from request', currentReqId);
        return;
      }

      // Universal template property enforcement for Services & Hiring master templates
      const activeStyle = activeCategory === 'hiring'
        ? 'hiring-master-1080'
        : ((activeStyleId === 'signature-orange-1080' || activeStyleId === 'services-fixed-1080') ? activeStyleId : 'signature-orange-1080');

      // Phase 8: Strict factual hiring verification (never fabricate skills, salary, location, or experience)
      if (activeStyle === 'hiring-master-1080') {
        const defaultEmail = brand?.hrEmail || 'hr@infinitetechai.com';
        const verifiedHiring = extractVerifiedHiringFacts(inputTopic, {
          ...generated,
          brand,
          hr_email: post?.hr_email ?? defaultEmail,
          apply_heading: post?.apply_heading ?? 'HOW TO APPLY',
          apply_prompt: post?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.',
          apply_subject_note: post?.apply_subject_note ?? `Send your CV to ${post?.hr_email ?? defaultEmail} to apply.`
        });
        Object.assign(generated, verifiedHiring);
      } else {
        Object.assign(generated, stripHiringFields(generated));
      }

      const topLow = (inputTopic + ' ' + (generated.headline || '')).toLowerCase();
      if (!generated.supportingHeading) {
        generated.supportingHeading = deriveDynamicSectionHeading(inputTopic, generated.headline);
      }
      // Never allow hiring-only CTAs on Services & Solutions unless explicitly requested in the brief
      const userRequestedHiringCta = /\b(apply\s*now|send\s*(?:your\s*)?(?:cv|resume))\b/i.test(inputTopic);
      if (activeStyle !== 'hiring-master-1080' && !userRequestedHiringCta && /\b(apply\s*now|send\s*(?:your\s*)?(?:cv|resume)|join\s*our\s*team)\b/i.test(String(generated.cta || ''))) {
        generated.cta = '';
      }
      // Preserve contextual Groq CTA; derive topic-aware dynamic CTA if empty
      if (!generated.cta || !String(generated.cta).trim()) {
        if (activeStyle === 'hiring-master-1080' || /\b(recruit|hiring|hire|talent|job|career)\b/.test(topLow)) generated.cta = 'APPLY NOW';
        else if (/\b(education|training|course|campus|academy|bootcamp)\b/.test(topLow)) generated.cta = 'Enroll Today';
        else if (/\b(e-?commerce|store|shop|shopify)\b/.test(topLow)) generated.cta = 'Build Your Store';
        else if (/\b(photography|photo|studio|shoot)\b/.test(topLow)) generated.cta = 'Book a Session';
        else if (/\b(healthcare|clinic|medical|patient)\b/.test(topLow)) generated.cta = 'Schedule Consultation';
        else if (/\b(interior|design|space|decor)\b/.test(topLow)) generated.cta = 'Book a Consultation';
        else if (/\b(renewable|solar|energy|clean\s*tech)\b/.test(topLow)) generated.cta = 'Explore Clean Energy';
        else if (/\b(financ|accounting|tax|advisory)\b/.test(topLow)) generated.cta = 'Book a Consultation';
        else if (/\b(market|seo|branding|agency|campaign)\b/.test(topLow)) generated.cta = 'Grow Your Business';
        else if (/\b(software|web|mobile|app|full stack|coding)\b/.test(topLow)) generated.cta = 'Discuss Your Project';
        else if (/\b(cloud|devops|infrastructure|aws|azure)\b/.test(topLow)) generated.cta = 'Talk to Our Team';
        else if (/\b(cyber|security)\b/.test(topLow)) generated.cta = 'Get a Free Consultation';
        else if (/\b(ai|machine learning|automation|neural)\b/.test(topLow)) generated.cta = 'Explore AI Solutions';
        else generated.cta = 'Contact Us';
      }
      // Never inject hardcoded generic descriptions; fall back to Groq tagline only if description missing
      if (!generated.description || !String(generated.description).trim()) {
        generated.description = generated.tagline || generated.supportingText || '';
      }
      if (!generated.quote) {
        generated.quote = generated.keyMessage || generated.tagline || '';
      }
      // Never invent or hardcode contact info — Brand Settings is the single source of truth
      delete generated.phone;
      delete generated.website;

      if (activeCategory === 'festival') {
        generated.points = [];
        generated.deliverables = [];
        generated.keyPoints = [];
      } else if (activeStyle === 'signature-orange-1080') {
        const candidatePts = (Array.isArray(generated.points) && generated.points.length > 0)
          ? generated.points
          : (Array.isArray(generated.deliverables) && generated.deliverables.length > 0)
            ? generated.deliverables
            : (Array.isArray(generated.keyPoints) && generated.keyPoints.length > 0)
              ? generated.keyPoints
              : (Array.isArray(generated.features) && generated.features.length > 0)
                ? generated.features
                : (Array.isArray(generated.keyBenefits) ? generated.keyBenefits : []);
        // Guard against unrelated AI bullets leaking onto non-AI topics (e.g., renewable energy)
        const isAiTopic = /\b(ai|artificial intelligence|machine learning|ml|chatbot|llm|automation|neural)\b/i.test(inputTopic);
        const filteredPts = isAiTopic
          ? candidatePts
          : candidatePts.filter(p => {
              const txt = typeof p === 'object' && p !== null ? `${p.title || ''} ${p.desc || ''}` : String(p || '');
              return !/\b(ai-powered business automation|intelligent chatbots|machine learning solutions|computer vision applications)\b/i.test(txt);
            });
        const postForSection = {
          ...generated,
          points: filteredPts,
          deliverables: filteredPts,
          keyPoints: filteredPts,
          category: activeCategory,
          topic: inputTopic,
          signaturePointsEdited: false
        };
        const sigSection = buildSignatureServiceSection(postForSection, inputTopic);
        generated.signatureSectionHeading = sigSection.heading;
        generated.signaturePointsEdited = false;
        generated.points = sigSection.bullets;
        generated.deliverables = sigSection.bullets;
        generated.keyPoints = sigSection.bullets;
        generated.compatibilityValidation = {
          valid: !sigSection.bullets.some(b => /\b(\w+)\s+\1\b/i.test(b)),
          reason: 'Signature Marketing bullets validated against topic domain and duplicate-word guard'
        };
      } else if (activeStyle !== 'hiring-master-1080') {
      let activePts = [];
      if (Array.isArray(generated.points) && generated.points.length > 0) {
        activePts = generated.points;
      } else if (Array.isArray(generated.deliverables) && generated.deliverables.length > 0) {
        activePts = generated.deliverables;
      } else if (Array.isArray(generated.keyPoints) && generated.keyPoints.length > 0) {
        activePts = generated.keyPoints;
      } else if (Array.isArray(generated.keyBenefits) && generated.keyBenefits.length > 0) {
        activePts = generated.keyBenefits;
      }

      if (activePts.length === 0) {
        const dom = detectTopicDomain(topLow);
        activePts = (dom?.deliverables || []).slice(0, 5);
      }
      activePts = activePts
        .map(p => {
          const s = typeof p === 'object' && p !== null ? (p.title || p.desc || String(p)) : String(p || '');
          return s.replace(/^[\s•\-*✓✔→]+/, '').replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean)
        .slice(0, 5);
      generated.points = activePts;
      generated.deliverables = activePts;
      generated.keyPoints = activePts;
      generated.compatibilityValidation = {
        valid: activePts.length > 0 && !activePts.some(b => /\b(\w+)\s+\1\b/i.test(b)),
        reason: 'Services points validated for completeness and domain match'
      };
      }

      // Subject-aware photograph selection (topic + category + Groq visual concept/prompt + headline)
      // Never carry a stale photo from an unrelated previous topic; preserve explicitly uploaded images.
      const isNewTopic = String(inputTopic || '').trim().toLowerCase() !== String(post?.topic || '').trim().toLowerCase();
      const safePreviousPhoto = isNewTopic ? null : previousValidPhoto;
      if (!post?.uploadedImage) {
        if (activeStyle === 'signature-orange-1080' || activeStyle === 'hiring-master-1080') {
          const photoMatch = selectTopicPhoto({
            topic: inputTopic,
            category: generated.detected_category || activeCategory,
            post: generated,
            previousImageUrl: safePreviousPhoto
          });

          if (photoMatch.matched && photoMatch.url) {
            generated.imageUrl = photoMatch.url;
            generated.localFolder = photoMatch.folder;
            generated.localImageIndex = photoMatch.index;
            generated.localTotalImages = photoMatch.total;
            generated.photoMatchStatus = 'matched';
            generated.imageX = 0;
            generated.imageY = 0;
            generated.imageScale = 1;
          } else {
            generated.imageUrl = safePreviousPhoto;
            generated.localFolder = isNewTopic ? null : (post?.localFolder || null);
            generated.localImageIndex = isNewTopic ? 0 : (post?.localImageIndex ?? 0);
            generated.localTotalImages = isNewTopic ? 0 : (post?.localTotalImages ?? 0);
            generated.photoMatchStatus = 'unmatched';
            generated.imageX = isNewTopic ? 0 : (post?.imageX ?? 0);
            generated.imageY = isNewTopic ? 0 : (post?.imageY ?? 0);
            generated.imageScale = isNewTopic ? 1 : (post?.imageScale ?? 1);
          }
        } else {
          generated.imageUrl = resolveServiceIllustrationUrl({ ...generated, imageUrl: '' }, inputTopic);
        }
      }

      generated.styleId = activeStyle;
      generated.formatId = 'instagram-square';
      setStyleId(activeStyle);
      setFormatId('instagram-square');

      generated.category = activeCategory;
      setPost(generated);
    } catch (err) {
      console.error('Generation error:', err);
      onShowToast?.({ type: 'error', message: `Content generation failed: ${err.message || 'Unknown error'}` });
    } finally {
      setIsGenerating(false);
    }
  };

  // Regenerate content (re-queries Groq when active; preserves authoritative category and truth rules)
  const handleRegenerateContent = async () => {
    const briefInput = topic.trim() || post?.headline || '';
    if (!briefInput) return;
    const currentReqId = ++generationReqIdRef.current;
    setIsRegenerating(true);
    setIsSaved(false);

    try {
      const activeCat = selectedCategory || post?.category || 'knowledge';
      const nextIndex = variationIndex + 1;
      setVariationIndex(nextIndex);

      if (groqService.getApiKey()) {
        const groqRes = await groqService.generatePostAndImagePrompt(briefInput, brand, true, activeCat);
        if (!groqRes.success) {
          onShowToast?.({ type: 'error', message: groqRes.error || 'Groq regeneration failed validation.' });
          return;
        }
        if (groqRes.success && groqRes.data) {
          if (currentReqId !== generationReqIdRef.current) return;
          let freshData = { ...groqRes.data };
          if (activeCat === 'hiring' || styleId === 'hiring-master-1080') {
            const defaultEmail = brand?.hrEmail || 'hr@infinitetechai.com';
            const verifiedHiring = extractVerifiedHiringFacts(briefInput, {
              ...freshData,
              brand,
              hr_email: post?.hr_email ?? defaultEmail,
              apply_heading: post?.apply_heading ?? 'HOW TO APPLY',
              apply_prompt: post?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.',
              apply_subject_note: post?.apply_subject_note ?? `Send your CV to ${post?.hr_email ?? defaultEmail} to apply.`
            });
            freshData = { ...freshData, ...verifiedHiring };
          } else {
            freshData = stripHiringFields(freshData);
            if (activeCat === 'festival') {
              freshData.points = [];
              freshData.deliverables = [];
              freshData.keyPoints = [];
            } else if (styleId === 'signature-orange-1080' && !post?.signaturePointsEdited) {
              const pts = (freshData.deliverables?.length ? freshData.deliverables : (freshData.keyPoints?.length ? freshData.keyPoints : (freshData.points?.length ? freshData.points : [])));
              const sigSection = buildSignatureServiceSection({ ...freshData, points: pts.length >= 4 ? pts : [], category: activeCat, topic: briefInput }, briefInput);
              freshData.signatureSectionHeading = sigSection.heading;
              freshData.points = sigSection.bullets;
              freshData.deliverables = sigSection.bullets;
              freshData.keyPoints = sigSection.bullets;
            } else if (activeCat === 'services') {
              const pts = (freshData.deliverables?.length ? freshData.deliverables : (freshData.keyPoints?.length ? freshData.keyPoints : (freshData.points?.length ? freshData.points : [])));
              if (pts.length > 0) {
                freshData.points = pts;
                freshData.deliverables = pts;
                freshData.keyPoints = pts;
              }
            }
          }
          setPost(prev => ({
            ...prev,
            ...freshData,
            category: activeCat,
            model_used: groqRes.model_used || groqRes.data.model_used || null,
            imageUrl: prev?.uploadedImage || prev?.imageUrl || null,
            uploadedImage: prev?.uploadedImage,
            cardOpacity: prev?.cardOpacity,
            cardStyle: prev?.cardStyle,
            bgOverlayOpacity: prev?.bgOverlayOpacity,
            showBackgroundImage: prev?.showBackgroundImage,
            imageX: prev?.imageX,
            imageY: prev?.imageY,
            imageScale: prev?.imageScale,
            logoUrl: prev?.logoUrl,
            showBrandingBadge: prev?.showBrandingBadge
          }));
          onShowToast?.({ type: 'success', message: 'Regenerated fresh Groq content!' });
          return;
        }
      }

      const smartCat = generateSmartCategoryContent(briefInput, activeCat, brand, nextIndex, styleId);
      const matching = generateMatchingDescription(briefInput, brand, nextIndex);
      if (currentReqId !== generationReqIdRef.current) return;
      setPost(prev => ({
        ...prev,
        ...smartCat,
        ...matching,
        category: activeCat,
        headline: prev?.headline || briefInput,
        keyPoints: (activeCat === 'hiring' || (styleId && (styleId.startsWith('hiring-') || styleId.startsWith('tpl-hiring'))))
          ? (smartCat.requirements || matching.keyPoints)
          : (activeCat === 'services' || (styleId && (styleId.includes('service') || styleId.startsWith('tpl-services'))))
          ? (smartCat.deliverables?.slice(0, 4) || matching.keyPoints)
          : matching.keyPoints
      }));

      onShowToast?.({ type: 'info', message: 'Fresh content variation & key points generated!' });
    } finally {
      setIsRegenerating(false);
    }
  };

  // Regenerate visual design (toggles between verified templates)
  const handleRegenerateDesign = () => {
    setIsSaved(false);
    const nextStyle = styleId === 'signature-orange-1080' ? 'services-fixed-1080' : 'signature-orange-1080';
    handleSelectStyle(nextStyle);
  };

  // Automatically update description, key points, and caption based on a new headline
  const handleSyncDescriptionFromHeadline = async (newHeadline, showToast = true) => {
    if (!newHeadline || !newHeadline.trim()) return;
    setIsSaved(false);
    setIsRegenerating(true);

    try {
      // Preserve authoritative selected category
      const activeCat = selectedCategory || post?.category || 'knowledge';
      const nextVariation = showToast ? variationIndex + 1 : variationIndex;
      if (showToast) {
        setVariationIndex(nextVariation);
      }

      if (groqService.getApiKey()) {
        try {
          const groqRes = await groqService.generatePostAndImagePrompt(newHeadline, brand, true, activeCat);
          if (!groqRes.success) {
            onShowToast?.({ type: 'error', message: groqRes.error || 'Groq sync failed validation.' });
            return;
          }
          if (groqRes.success && groqRes.data) {
            setPost(prev => ({
              ...prev,
              ...groqRes.data,
              category: activeCat,
              model_used: groqRes.model_used || groqRes.data.model_used || null,
              headline: newHeadline,
              imageUrl: prev?.uploadedImage || prev?.imageUrl || null
            }));
            if (showToast) {
              onShowToast?.({ type: 'success', message: 'Template content updated with Groq!' });
            }
            return;
          }
        } catch (err) {
          onShowToast?.({ type: 'error', message: `Groq sync failed: ${err.message || 'Unknown error'}` });
          return;
        }
      }

      const smartCat = generateSmartCategoryContent(newHeadline, activeCat, brand, nextVariation, styleId);
      const matching = generateMatchingDescription(newHeadline, brand, nextVariation);

      if (matching.extractedTopic) {
        setTopic(matching.extractedTopic);
      }

      setPost(prev => ({
        ...prev,
        ...smartCat,
        ...matching,
        category: activeCat,
        topic: matching.extractedTopic || newHeadline,
        headline: newHeadline,
        description: matching.description,
        role: smartCat.role,
        roleTitle: smartCat.roleTitle,
        techStack: smartCat.techStack,
        requirements: smartCat.requirements,
        experience: smartCat.experience,
        salary: smartCat.salary,
        fresherSalary: smartCat.fresherSalary,
        stages: smartCat.stages,
        serviceName: smartCat.serviceName,
        productName: smartCat.productName,
        tagline: smartCat.tagline,
        deliverables: smartCat.deliverables,
        features: smartCat.features,
        phone: smartCat.phone,
        keyPoints: (activeCat === 'hiring' || (styleId && (styleId.startsWith('hiring-') || styleId.startsWith('tpl-hiring'))))
          ? smartCat.requirements
          : (activeCat === 'services' || (styleId && (styleId.includes('service') || styleId.startsWith('tpl-services'))))
          ? smartCat.deliverables.slice(0, 4)
          : (activeCat === 'product' || (styleId && (styleId.includes('product') || styleId.startsWith('tpl-product'))))
          ? smartCat.features.map(f => `${f.title}: ${f.desc}`)
          : matching.keyPoints,
        cta: activeCat === 'hiring' ? 'Send Your Resume →' : (matching.cta || 'Explore More'),
        imageUrl: prev?.uploadedImage || prev?.imageUrl || null
      }));

      if (showToast) {
        onShowToast?.({ type: 'info', message: 'Content synchronized from headline!' });
      }
    } finally {
      setIsRegenerating(false);
    }
  };

  // Dedicated generator to refresh ONLY key points from current headline
  const handleRegenerateKeyPoints = () => {
    const currentHeadline = post?.headline || topic.trim();
    if (!currentHeadline) {
      onShowToast?.({ type: 'error', message: 'Please enter a headline first.' });
      return;
    }
    setIsSaved(false);
    const nextVariation = variationIndex + 1;
    setVariationIndex(nextVariation);
    const matching = generateMatchingDescription(currentHeadline, brand, nextVariation);

    setPost(prev => {
      const updated = {
        ...prev,
        keyPoints: matching.keyPoints
      };
      const headline = updated.headline || '';
      const description = updated.description || '';
      const keyPoints = updated.keyPoints || [];
      const cta = updated.cta || '';
      const hashtags = updated.hashtags || [];
      updated.caption = `${headline}\n\n${description}\n\nKey Takeaways:\n${keyPoints.map(kp => `✓ ${kp}`).join('\n')}\n\n💬 ${cta}\n\n${hashtags.join(' ')}\n\n—\nFollow ${brand?.companyName || 'Infinite Tech'} for more insights.`;
      return updated;
    });

    onShowToast?.({ type: 'success', message: 'Fresh key points generated!' });
  };

  // Dedicated generator to refresh ONLY Call to Action (CTA) from current headline
  const handleRegenerateCta = () => {
    const currentHeadline = post?.headline || topic.trim();
    if (!currentHeadline) {
      onShowToast?.({ type: 'error', message: 'Please enter a headline first.' });
      return;
    }
    setIsSaved(false);
    const nextVariation = variationIndex + 1;
    setVariationIndex(nextVariation);
    const matching = generateMatchingDescription(currentHeadline, brand, nextVariation);

    setPost(prev => {
      const updated = {
        ...prev,
        cta: matching.cta
      };
      const headline = updated.headline || '';
      const description = updated.description || '';
      const keyPoints = updated.keyPoints || [];
      const cta = updated.cta || '';
      const hashtags = updated.hashtags || [];
      updated.caption = `${headline}\n\n${description}\n\nKey Takeaways:\n${keyPoints.map(kp => `✓ ${kp}`).join('\n')}\n\n💬 ${cta}\n\n${hashtags.join(' ')}\n\n—\nFollow ${brand?.companyName || 'Infinite Tech'} for more insights.`;
      return updated;
    });

    onShowToast?.({ type: 'success', message: 'Fresh tailored Call to Action generated!' });
  };

  // Live content field edit
  const handleUpdateField = (field, value) => {
    setIsSaved(false);
    setPost(prev => {
      const isOverlayToggle = field === 'showTemplateOverlay';
      const updated = {
        ...prev,
        [field]: value,
        isCustomized: isOverlayToggle ? prev?.isCustomized : true
      };
      if (field === 'headline') {
        updated.cleanTopic = extractCoreTopic(value);
      }
      if (isOverlayToggle && value === false) {
        updated.userToggledOverlayOff = true;
      } else if (isOverlayToggle && value === true) {
        updated.userToggledOverlayOff = false;
      }
      // If headline or description changed, sync caption
      if (field === 'headline' || field === 'description') {
        const headline = field === 'headline' ? value : updated.headline;
        const description = field === 'description' ? value : updated.description;
        const keyPoints = updated.keyPoints || [];
        const cta = updated.cta || '';
        const hashtags = updated.hashtags || [];
        updated.caption = `${headline}\n\n${description}\n\nKey Takeaways:\n${keyPoints.map(kp => `✓ ${kp}`).join('\n')}\n\n💬 ${cta}\n\n${hashtags.join(' ')}\n\n—\nFollow ${brand?.companyName || 'Infinite Tech'} for more insights.`;
      }
      return updated;
    });
  };

  // Save to My Posts & PostgreSQL Database (Step 4)
  const handleSavePost = async () => {
    if (!post || !canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png', 0.85);
      // Step 4: Track if user made corrections to AI generation
      let wasCorrected = false;
      const correctionDiffs = [];
      if (post?._originalAiSnapshot) {
        const snap = post._originalAiSnapshot;
        if (snap.headline && post.headline && snap.headline !== post.headline) {
          wasCorrected = true;
          correctionDiffs.push({ field: 'headline', before: snap.headline, after: post.headline });
        }
        if (snap.features && post.features && JSON.stringify(snap.features) !== JSON.stringify(post.features)) {
          wasCorrected = true;
          correctionDiffs.push({ field: 'features', before: snap.features, after: post.features });
        }
        if (snap.cta && post.cta && snap.cta !== post.cta) {
          wasCorrected = true;
          correctionDiffs.push({ field: 'cta', before: snap.cta, after: post.cta });
        }
      }

      const postToSave = {
        ...post,
        styleId,
        formatId,
        colorPaletteId,
        bgPattern,
        iconType,
        dataUrl,
        wasCorrectedByUser: wasCorrected,
        correctionDiffs: wasCorrected ? correctionDiffs : undefined,
        savedAt: new Date().toISOString()
      };

      // 1. Save to local browser cache & record learning corrections
      storageService.savePost(postToSave);
      if (wasCorrected) {
        storageService.recordCorrection(postToSave, correctionDiffs);
      }
      setIsSaved(true);

      // 2. Persist to PostgreSQL database asynchronously
      try {
        await backendApi.savePosterToDb(postToSave);
        onShowToast?.({ type: 'success', message: 'Saved to PostgreSQL database & local library!' });
      } catch (dbErr) {
        console.warn('Database save warning:', dbErr);
        onShowToast?.({ type: 'success', message: 'Saved to local library (offline fallback)!' });
      }
    } catch (err) {
      console.error('Failed to save post:', err);
      onShowToast?.({ type: 'error', message: 'Could not save post.' });
    }
  };

  // Multiple mode triggers navigation to Bulk Generator
  const handleGenerateBulk = () => {
    onNavigateToBulk?.(topic);
  };

  // Clarification actions (Phase 2.3)
  const handleConfirmClarification = (e) => {
    e?.preventDefault();
    const detail = clarificationInput.trim();
    if (!detail) {
      onShowToast?.({ type: 'warning', message: 'Please provide missing details to proceed.' });
      return;
    }
    const cat = clarificationState?.detectedCategory;
    let nextBrief = detail;
    if (cat && cat !== 'ambiguous' && cat !== 'knowledge') {
      nextBrief = `${cat}: ${detail}`;
    }
    setTopic(detail);
    setClarificationState(null);
    setClarificationInput('');
    handleGenerateSingle(nextBrief);
  };

  const handleDismissClarification = () => {
    setClarificationState(null);
    setClarificationInput('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Topic Input Area */}
      <div className="relative z-20">
        <TopicInput
        topic={topic}
        setTopic={setTopic}
        onGenerateSingle={handleGenerateSingle}
        onGenerateBulk={handleGenerateBulk}
        isGenerating={isGenerating}
        mode={mode}
        setMode={setMode}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategoryChange}
        selectionMode={selectionMode}
        onChangeSelectionMode={setSelectionMode}
        llmSelection={post?.selection_reason ? {
          category: post?.detected_category || selectedCategory,
          templateId: post?.selected_template_id || styleId,
          reason: post?.selection_reason,
          confidence: post?.confidence_score,
          intent: post?.topic_intent
        } : null}
        onCycleImage={handleCycleTopicImage}
        currentFolder={post?.localFolder}
        currentImageIndex={post?.localImageIndex ?? 0}
        totalImages={post?.localTotalImages ?? 0}
        onSelectKeyword={handleSelectKeyword}
      />
      </div>

      {/* Clarification Alert Card (Phase 2.3) */}
      {clarificationState && (
        <div className="bg-slate-900/95 border border-amber-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md relative animate-fadeIn transition-all">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-amber-400">
                    Additional Details Needed
                  </span>
                  <h4 className="text-sm md:text-base font-semibold text-white mt-0.5">
                    {clarificationState.question}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleDismissClarification}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-400">
                Original input preserved: <span className="text-slate-200 font-medium">"{clarificationState.originalInput}"</span>. To ensure factual accuracy, InfiniteTech AI never invents company claims, metrics, or job positions.
              </p>

              <form onSubmit={handleConfirmClarification} className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={clarificationInput}
                  onChange={(e) => setClarificationInput(e.target.value)}
                  placeholder="E.g., Senior AI/ML Engineer, Cloud Migration, Diwali..."
                  className="flex-1 bg-slate-800/90 border border-slate-700 focus:border-amber-500 text-white text-sm rounded-lg px-3.5 py-2.5 outline-none transition-all placeholder:text-slate-500"
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-semibold text-sm rounded-lg shadow-md transition-all shrink-0 cursor-pointer"
                  >
                    <span>Continue Generation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissClarification}
                    className="px-3 py-2.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 2. Main Studio Grid (Content Editor on Left, Live Image on Right) */}
      {post && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Content Editor & Controls (7 cols on large screens) */}
          <div className="lg:col-span-6 space-y-6">
            <ContentEditor
              post={post}
              selectedCategory={selectedCategory}
              styleId={styleId}
              onUpdateField={handleUpdateField}
              onSyncDescriptionFromHeadline={handleSyncDescriptionFromHeadline}
              onRegenerateKeyPoints={handleRegenerateKeyPoints}
              onRegenerateCta={handleRegenerateCta}
              onRegenerateContent={handleRegenerateContent}
              isRegenerating={isRegenerating}
              onShowToast={onShowToast}
              brand={brand}
            />

            <ImageControls
              canvasRef={canvasRef}
              post={post}
              brand={brand}
              selectedCategory={selectedCategory}
              styleId={styleId}
              setStyleId={handleSelectStyle}
              formatId={formatId}
              setFormatId={setFormatId}
              colorPaletteId={colorPaletteId}
              setColorPaletteId={setColorPaletteId}
              bgPattern={bgPattern}
              setBgPattern={setBgPattern}
              iconType={iconType}
              setIconType={setIconType}
              onUpdateField={handleUpdateField}
              onRegenerateDesign={handleRegenerateDesign}
              onSavePost={handleSavePost}
              onShowToast={onShowToast}
              isSaved={isSaved}
            />

            <PublishToPlatformsPanel
              post={post}
              brand={brand}
              canvasRef={canvasRef}
              onShowToast={onShowToast}
            />
          </div>

          {/* Right Column: Sticky Live Image Preview (6 cols on large screens) */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 relative z-10">
            <ImagePreview
              canvasRef={canvasRef}
              post={post}
              brand={brand}
              styleId={styleId}
              formatId={formatId}
              colorPaletteId={colorPaletteId}
              bgPattern={bgPattern}
              iconType={iconType}
              onShowToast={onShowToast}
            />
          </div>
        </div>
      )}
    </div>
  );
}
