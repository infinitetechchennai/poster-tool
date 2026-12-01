import React from 'react';
import './ServicesPoster1080.css';

/**
 * PosterLogo — Fixed position top-right brand logo
 */
export function PosterLogo({ logoUrl = '/logo.png', companyName = 'InfiniteTech AI' }) {
  return (
    <div className="services-poster-logo">
      <img
        src={logoUrl || '/logo.png'}
        alt={companyName || 'InfiniteTech AI'}
        className="services-poster-logo-img"
        onError={(e) => {
          e.target.onerror = null;
          e.target.src = '/logo.png';
        }}
      />
    </div>
  );
}

/**
 * PosterTitle — Fixed position upper-left title
 */
export function PosterTitle({ title = 'AI DEVELOPMENT SERVICES' }) {
  return (
    <div className="services-poster-title">
      <h1>{title}</h1>
    </div>
  );
}

/**
 * PosterHeader — Container holding PosterTitle and PosterLogo
 */
export function PosterHeader({ title, logoUrl, companyName }) {
  return (
    <header className="services-poster-header">
      <PosterTitle title={title} />
      <PosterLogo logoUrl={logoUrl} companyName={companyName} />
    </header>
  );
}

/**
 * SupportingHeading — Fixed heading directly under the title
 */
export function SupportingHeading({ heading = 'WHAT CAN AI DO FOR YOUR BUSINESS?' }) {
  return (
    <div className="services-supporting-heading">
      <h2>{heading}</h2>
    </div>
  );
}

/**
 * ServicePoints — Fixed left-column list of 5-7 service capabilities with teal checkmarks
 */
export function ServicePoints({ points = [] }) {
  const displayPoints = Array.isArray(points) && points.length > 0
    ? points.slice(0, 7)
    : [
        'AI-Powered Business Automation',
        'Intelligent Chatbots & Virtual Assistants',
        'Custom Machine Learning Solutions',
        'Predictive Analytics & Forecasting',
        'Computer Vision Applications',
        'Custom AI Software Development'
      ];

  return (
    <div className="services-points-container">
      {displayPoints.map((point, index) => {
        const text = typeof point === 'object' && point !== null
          ? (point.title || point.desc || String(point))
          : String(point);
        return (
          <div key={index} className="services-point-item">
            <span className="services-point-bullet" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="services-point-check" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <span className="services-point-text">{text}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * PosterCTA — Fixed position action button on lower-left
 */
export function PosterCTA({ cta = 'GET FREE QUOTE', onClick }) {
  return (
    <div className="services-poster-cta-wrapper">
      <button type="button" className="services-poster-cta-btn" onClick={onClick}>
        {cta}
      </button>
    </div>
  );
}

/**
 * PosterQuote — Centered quote directly above the footer
 */
export function PosterQuote({ quote = "DON'T JUST RUN A BUSINESS. BUILD AN INTELLIGENT ONE." }) {
  if (!quote) return null;
  const cleanQuote = quote.trim().replace(/^["']|["']$/g, '');
  return (
    <div className="services-poster-quote">
      <p>"{cleanQuote}"</p>
    </div>
  );
}

/**
 * PosterIllustration — Fixed bounding box right-column illustration
 */
export function PosterIllustration({ imageUrl, topic }) {
  return (
    <div className="services-poster-illustration-area">
      <div className="services-illustration-img-wrapper">
        <img
          src={imageUrl}
          alt={topic || 'Service Illustration'}
          className="services-illustration-img"
        />
      </div>
      <div className="services-illustration-ground-line" />
    </div>
  );
}

/**
 * PosterFooter — Fixed bottom bar with contact phone and website
 */
export function PosterFooter({ phone = '+91-9884777171', website = 'www.infinitetechai.com' }) {
  return (
    <footer className="services-poster-footer">
      <div className="services-footer-left">
        <span>Reach Us : {phone}</span>
      </div>
      <div className="services-footer-right">
        <span>web : {website}</span>
      </div>
    </footer>
  );
}

/**
 * Helper to pick the default topic illustration when none is uploaded or provided
 */
export function resolveServiceIllustration(post, topic = '') {
  if (post?.uploadedImage) return post.uploadedImage;
  if (post?.imageUrl && !post.imageUrl.includes('pexels-') && !post.imageUrl.includes('unsplash.com')) {
    return post.imageUrl;
  }
  const text = ((post?.headline || '') + ' ' + (topic || '') + ' ' + (post?.topic || '')).toLowerCase();
  if (text.includes('cyber') || text.includes('security') || text.includes('soc') || text.includes('penetration') || text.includes('threat') || text.includes('infosec')) {
    return '/assets/illustrations/services_cybersecurity.png';
  }
  if (text.includes('data') || text.includes('analytic') || text.includes('bi') || text.includes('dashboard') || text.includes('intelligence')) {
    return '/assets/illustrations/services_data_analytics.png';
  }
  if (text.includes('custom software') || text.includes('software development') || text.includes('software engineer') || (text.includes('software') && !text.includes('mobile'))) {
    return '/assets/illustrations/services_software_development.png';
  }
  if (text.includes('web') || text.includes('website') || text.includes('frontend') || text.includes('full stack') || text.includes('site')) {
    return '/assets/illustrations/services_web_development.png';
  }
  if (text.includes('mobile') || text.includes('app') || text.includes('ios') || text.includes('android') || text.includes('flutter')) {
    return '/assets/illustrations/services_mobile_development.png';
  }
  if (text.includes('cloud') || text.includes('devops') || text.includes('aws') || text.includes('kubernetes') || text.includes('server') || text.includes('infrastructure')) {
    return '/assets/illustrations/services_cloud_services.png';
  }
  if (text.includes('marketing') || text.includes('seo') || text.includes('growth') || text.includes('campaign') || text.includes('social media')) {
    return '/assets/illustrations/services_digital_marketing.png';
  }
  return '/assets/illustrations/services_ai_development.png';
}

/**
 * ServicesPoster1080 — Master Fixed-Layout Services Poster (1080 × 1080 px)
 */
export default function ServicesPoster1080({ post, brand, scale = 1, className = '', onCtaClick }) {
  const title = post?.headline || post?.title || 'AI DEVELOPMENT SERVICES';
  const supportingHeading = post?.supportingHeading || post?.headlinePrefix || post?.tagline || 'WHAT CAN AI DO FOR YOUR BUSINESS?';
  const points = post?.keyPoints || post?.deliverables || post?.points || post?.servicePoints || [];
  const cta = post?.cta || 'GET FREE QUOTE';
  const quote = post?.quote || post?.keyMessage || "DON'T JUST RUN A BUSINESS. BUILD AN INTELLIGENT ONE.";
  const logoUrl = post?.logoUrl || brand?.logoUrl || '/logo.png';
  const phone = post?.phone || brand?.phone || '+91-9884777171';
  const website = post?.website || brand?.websiteUrl || 'www.infinitetechai.com';
  const illustrationUrl = resolveServiceIllustration(post, post?.topic);

  return (
    <div
      className={`services-poster-1080 ${className}`}
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left'
      }}
    >
      <PosterHeader title={title} logoUrl={logoUrl} companyName={brand?.companyName} />
      <SupportingHeading heading={supportingHeading} />

      <div className="services-poster-body">
        <div className="services-poster-left-col">
          <ServicePoints points={points} />
          <PosterCTA cta={cta} onClick={onCtaClick} />
        </div>
        <div className="services-poster-right-col">
          <PosterIllustration imageUrl={illustrationUrl} topic={post?.topic || title} />
        </div>
      </div>

      <PosterQuote quote={quote} />
      <PosterFooter phone={phone} website={website} />
    </div>
  );
}
