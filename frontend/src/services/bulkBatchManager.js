import { renderPostToCanvas } from './imageRenderer';
import { selectTopicPhoto } from './topicPhotoSelector';
import { resolveServiceIllustrationUrl } from './renderers/servicesFixedRenderer';
import { backendApi } from './backendApi';

/**
 * Renders a completed backend BulkBatchItem on an offscreen HTML5 Canvas 2D
 * using the approved 4 master templates × 7 formats, and saves it idempotently
 * via POST /api/v2/posters so it appears automatically in My Posts.
 */
export async function renderAndPersistBatchItemPoster(item, brand = {}) {
  if (!item?.content_id) return null;

  const raw = item.raw_payload || {};
  const category = item.category || raw.detected_category || raw.category || 'services';
  const validTemplates = new Set([
    'hiring-master-1080',
    'services-fixed-1080',
    'signature-orange-1080',
    'festival-universal-1080',
  ]);
  let styleId = validTemplates.has(item.template_id)
    ? item.template_id
    : (category === 'hiring'
      ? 'hiring-master-1080'
      : (category === 'festival' ? 'festival-universal-1080' : 'signature-orange-1080'));
  if (category === 'hiring') styleId = 'hiring-master-1080';
  else if (styleId === 'hiring-master-1080') styleId = 'signature-orange-1080';

  const isFest = styleId === 'festival-universal-1080' || category === 'festival';
  const rawPts = Array.isArray(item.bullet_points) && item.bullet_points.length > 0
    ? item.bullet_points
    : (Array.isArray(raw.points) ? raw.points : (Array.isArray(raw.keyPoints) ? raw.keyPoints : []));
  const cleanPts = isFest
    ? rawPts.filter((p) => !/\b(ai\s+development|software\s+development|our\s+capabilities|free\s+quote|book\s+a\s+demo|consulting)\b/i.test(String(p || ''))).slice(0, 3)
    : rawPts;

  const keywordInput = item.normalized_keyword || item.original_keyword || item.keyword_cluster || '';
  const width = Number(item.target_width) || 1080;
  const height = Number(item.target_height) || 1080;

  const postObj = {
    ...raw,
    keyword_id: item.keyword_id,
    original_keyword: item.original_keyword,
    normalized_keyword: item.normalized_keyword,
    keyword_cluster: item.keyword_cluster,
    platform: item.platform,
    topic: keywordInput,
    category,
    styleId,
    formatId: item.format_id || 'instagram-square',
    targetWidth: width,
    targetHeight: height,
    headline: item.headline || raw.headline || keywordInput,
    subheadline: item.subheadline || raw.subheadline || '',
    description: item.description || raw.description || '',
    cta: item.cta || raw.cta || (isFest ? 'Celebrate With Us' : 'Get Free Quote'),
    secondaryMessage: item.secondary_message || raw.secondaryMessage || raw.keyMessage || '',
    caption: item.linkedin_caption || raw.caption || '',
    hashtags: Array.isArray(item.hashtags) ? item.hashtags : (raw.hashtags || []),
    serviceName: isFest ? null : raw.serviceName,
    points: cleanPts,
    deliverables: isFest ? [] : cleanPts,
    keyPoints: cleanPts,
  };

  if (styleId === 'services-fixed-1080') {
    postObj.imageUrl = resolveServiceIllustrationUrl({ ...postObj, imageUrl: '' }, keywordInput);
  } else if (styleId === 'festival-universal-1080') {
    const photoMatch = selectTopicPhoto({
      topic: keywordInput,
      category,
      post: postObj,
      previousImageUrl: null,
    });
    postObj.photoMatchStatus = photoMatch.matched ? 'matched' : 'unmatched';
    postObj.imageUrl = photoMatch.matched ? photoMatch.url : null;
  } else {
    const photoMatch = selectTopicPhoto({
      topic: keywordInput,
      category,
      post: postObj,
      previousImageUrl: null,
    });
    postObj.imageUrl = photoMatch.url || '/images_ai/AI_ML/pexels-pavel-danilyuk-8439099.jpg';
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  await renderPostToCanvas({
    canvas,
    post: postObj,
    brand: brand || {},
    styleId,
    formatId: item.format_id || 'instagram-square',
    paletteId: 'corporate-navy',
    bgPattern: 'dots',
    iconType: 'auto',
    customBgImage: null,
    showWatermark: false,
  });

  // Verify the canvas actually rendered non-blank pixel content before persisting
  const ctx = canvas.getContext('2d');
  const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let nonBlankPixels = 0;
  for (let i = 0; i < sample.length; i += 400) {
    const r = sample[i], g = sample[i + 1], b = sample[i + 2], a = sample[i + 3];
    if (a > 0 && (r < 250 || g < 250 || b < 250)) {
      nonBlankPixels++;
    }
  }
  if (nonBlankPixels < 15) {
    throw new Error(`Rendered canvas appears blank for ${item.keyword_id} — aborted poster save.`);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const dataUrl = canvas.toDataURL('image/png', 0.92);
  if (!blob || blob.size < 5000 || !dataUrl || !dataUrl.startsWith('data:image/png')) {
    throw new Error(`Failed to render valid PNG data URL for ${item.keyword_id}`);
  }

  return await backendApi.savePosterV2({
    content_id: item.content_id,
    version_id: item.version_id || null,
    render_engine: 'canvas_web',
    output_format: 'png',
    data_url: dataUrl,
    dimensions_width: width,
    dimensions_height: height,
  });
}

