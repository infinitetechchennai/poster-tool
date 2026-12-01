import React from 'react';
import {
  splitHeadline3Lines,
  resolveSignaturePhotoUrl,
  buildSignatureServiceSection
} from '../../services/renderers/signatureMarketingRenderer';
import './SignatureMarketingTemplate.css';

export { splitHeadline3Lines, resolveSignaturePhotoUrl, buildSignatureServiceSection };

/**
 * SignatureBackground — Background SVG with diagonal orange geometry and faceted shapes
 */
export function SignatureBackground() {
  return (
    <svg
      className="signature-bg-svg"
      viewBox="0 0 1080 1080"
      width="1080"
      height="1080"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sigMainDiag" x1="760" y1="0" x2="1080" y2="1080" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EA6226" />
          <stop offset="100%" stopColor="#EE9132" />
        </linearGradient>
        <linearGradient id="sigFacetBottom" x1="465" y1="1080" x2="850" y2="780" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F28E2B" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#EE9132" stopOpacity="0.3" />
        </linearGradient>
      </defs>

      <path d="M 760 0 L 1080 0 L 1080 1080 L 465 1080 Z" fill="url(#sigMainDiag)" />
      <path d="M 465 1080 L 680 1080 L 850 780 Z" fill="url(#sigFacetBottom)" />
      <path d="M 760 1080 L 1080 1080 L 1080 840 Z" fill="#D9531E" fillOpacity="0.45" />
      <path d="M 920 0 L 1080 0 L 1080 180 Z" fill="#F4A261" fillOpacity="0.35" />
    </svg>
  );
}

/**
 * SignatureLogo — Brand logo in the upper-left corner (strictly from Brand Settings)
 */
export function SignatureLogo({ logoUrl, companyName = 'InfiniteTech AI' }) {
  const cleanLogo = String(logoUrl || '').trim();
  if (!cleanLogo) return null;
  return (
    <div className="signature-poster-logo">
      <img
        src={cleanLogo}
        alt={companyName || 'Brand Logo'}
        className="signature-poster-logo-img"
      />
    </div>
  );
}

/**
 * SignatureHeadline — 3-tier headline (Light dark, Bold dark, Bold orange)
 */
export function SignatureHeadline({ headline, line1, line2, line3 }) {
  const lines = (line1 !== undefined && line3 !== undefined)
    ? { line1, line2: line2 || '', line3 }
    : splitHeadline3Lines(headline);

  const maxLen = Math.max(
    (lines.line1 || '').length,
    (lines.line2 || '').length,
    (lines.line3 || '').length
  );
  const scale = maxLen > 24 ? 0.56 : (maxLen > 18 ? 0.68 : (maxLen > 13 ? 0.82 : 1));

  return (
    <div className="signature-headline-block" style={{ '--headline-scale': scale }}>
      {lines.line1 && <div className="signature-headline-line1">{lines.line1}</div>}
      {lines.line2 && <div className="signature-headline-line2">{lines.line2}</div>}
      {lines.line3 && <div className="signature-headline-line3">{lines.line3}</div>}
    </div>
  );
}

/**
 * SignatureDivider — Short horizontal orange divider line
 */
export function SignatureDivider() {
  return <div className="signature-divider" />;
}

/**
 * SignatureDescription — Contextual descriptive paragraph below divider (no hardcoded fallback)
 */
export function SignatureDescription({ description }) {
  const text = String(description || '').trim();
  if (!text) return null;
  return (
    <div className="signature-description">
      <p>{text}</p>
    </div>
  );
}

/**
 * SignatureCTA — Rounded pill orange button with arrow circle
 */
export function SignatureCTA({ cta, onClick }) {
  const text = String(cta || '').trim();
  if (!text) return null;
  return (
    <div className="signature-cta-wrapper">
      <button type="button" className="signature-cta-btn" onClick={onClick}>
        <span>{text}</span>
        <span className="signature-cta-arrow" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </span>
      </button>
    </div>
  );
}

/**
 * SignatureWebsite — Website link directly below CTA (strictly from Brand Settings)
 */
export function SignatureWebsite({ website }) {
  const cleanWeb = String(website || '').trim();
  if (!cleanWeb) return null;
  return (
    <div className="signature-website">
      <span>{cleanWeb}</span>
    </div>
  );
}

/**
 * SignatureContact — Phone icon + GET IN CONTACT + Phone number (strictly from Brand Settings)
 */
export function SignatureContact({ phone }) {
  const cleanPhone = String(phone || '').trim();
  if (!cleanPhone) return null;
  return (
    <div className="signature-contact-block">
      <div className="signature-contact-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
          <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
        </svg>
      </div>
      <div className="signature-contact-info">
        <span className="signature-contact-label">GET IN CONTACT</span>
        <span className="signature-contact-number">{cleanPhone}</span>
      </div>
    </div>
  );
}

/**
 * SignatureCirclePhoto — Fixed circular frame with user pan (imageX/imageY) & zoom (imageScale)
 */
export function SignatureCirclePhoto({
  photoUrl,
  alt = 'Featured Photograph',
  imageX = 0,
  imageY = 0,
  imageScale = 1
}) {
  const zoom = Math.max(1, Math.min(2.5, Number(imageScale) || 1));
  const panX = Math.max(-100, Math.min(100, Number(imageX) || 0));
  const panY = Math.max(-100, Math.min(100, Number(imageY) || 0));

  return (
    <div className="signature-circle-outer-frame">
      <div className="signature-circle-white-ring">
        <div className="signature-circle-photo-mask">
          <img
            src={photoUrl}
            alt={alt}
            className="signature-circle-photo-img"
            style={{
              objectPosition: `${50 - panX * 0.5}% ${50 - panY * 0.5}%`,
              transform: zoom !== 1 ? `scale(${zoom})` : undefined,
              transformOrigin: '33% 50%'
            }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * SignatureServiceBullets — Dynamic Key Services heading + 4–5 concise bullet points
 */
export function SignatureServiceBullets({ heading, bullets = [] }) {
  if (!Array.isArray(bullets) || bullets.length === 0) return null;
  return (
    <div className="signature-bullets-section">
      {heading && <div className="signature-bullets-heading">{heading}</div>}
      <ul className="signature-bullets-list">
        {bullets.map((point, idx) => (
          <li key={idx} className="signature-bullet-item">
            <span className="signature-bullet-check" aria-hidden="true">✓</span>
            <span className="signature-bullet-text">{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * SignatureMarketingTemplate — Phase 8.3 Master Poster (Instagram Square 1080 × 1080 px)
 */
export default function SignatureMarketingTemplate({
  post,
  brand,
  scale = 1,
  className = '',
  onCtaClick
}) {
  const headline = post?.headline || post?.title || 'AI Development Services';
  const rawDesc = String(post?.description || '').trim();
  const description = rawDesc && rawDesc.toLowerCase() !== headline.trim().toLowerCase()
    ? rawDesc
    : String(post?.tagline || post?.supportingText || '').trim();
  const { heading: serviceHeading, bullets: serviceBullets } = buildSignatureServiceSection(post, post?.topic || headline);
  const hasBullets = serviceBullets.length > 0;
  const cta = post?.cta || post?.ctaText || '';
  const logoUrl = brand?.logoUrl ?? '';
  const website = brand?.websiteUrl ?? '';
  const phone = brand?.phone ?? '';
  const photoUrl = resolveSignaturePhotoUrl(post, post?.topic || headline);

  return (
    <div
      className={`signature-poster-1080 ${hasBullets ? 'signature-has-bullets' : ''} ${className}`}
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left'
      }}
    >
      <SignatureBackground />
      <SignatureLogo logoUrl={logoUrl} companyName={brand?.companyName} />

      <div className="signature-left-column">
        <SignatureHeadline
          headline={headline}
          line1={post?.headlineLine1}
          line2={post?.headlineLine2}
          line3={post?.headlineLine3}
        />
        <SignatureDivider />
        <SignatureDescription description={description} />
        <SignatureServiceBullets heading={serviceHeading} bullets={serviceBullets} />
        <SignatureCTA cta={cta} onClick={onCtaClick} />
        <SignatureWebsite website={website} />
      </div>

      <SignatureContact phone={phone} />

      <SignatureCirclePhoto
        photoUrl={photoUrl}
        alt={headline}
        imageX={post?.imageX ?? 0}
        imageY={post?.imageY ?? 0}
        imageScale={post?.imageScale ?? 1}
      />
    </div>
  );
}
