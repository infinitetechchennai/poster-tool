import React from 'react';
import { buildStructuredHiringSections } from '../../services/renderers/hiringMasterRenderer';
import { resolveSignaturePhotoUrl } from '../../services/renderers/signatureMarketingRenderer';
import './HiringMasterTemplate.css';

/**
 * HiringMasterTemplate — Phase 8.2 Enriched Hiring & Jobs Master Poster (1080 × 1080 px)
 * Matches hiringMasterRenderer.js with mandatory KEY SKILLS checkmark bullet section.
 */
export default function HiringMasterTemplate({
  post,
  brand,
  scale = 1,
  className = '',
  onCtaClick
}) {
  const jobTitle = String(post?.job_title || post?.role || post?.roleTitle || post?.headline || 'OPEN POSITION').toUpperCase();
  const intro = String(post?.introduction || post?.description || '').trim();
  const { metaPills, skills, highlights } = buildStructuredHiringSections(post);
  const cta = String(post?.cta || post?.ctaText || 'APPLY NOW').trim().toUpperCase();

  const logoUrl = String(brand?.logoUrl ?? '').trim();
  const phone = String(brand?.phone ?? '').trim();
  const website = String(brand?.websiteUrl ?? '').trim();

  const photoUrl = resolveSignaturePhotoUrl(post, post?.job_title || post?.role || post?.topic || jobTitle);
  const zoom = Math.max(1, Math.min(2.5, Number(post?.imageScale) || 1));
  const panX = Math.max(-100, Math.min(100, Number(post?.imageX) || 0));
  const panY = Math.max(-100, Math.min(100, Number(post?.imageY) || 0));

  return (
    <div
      className={`hiring-master-1080 ${className}`}
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left'
      }}
    >
      <svg
        className="hiring-master-bg-svg"
        viewBox="0 0 1080 1080"
        width="1080"
        height="1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M 618 0 L 1080 0 L 1080 968 L 740 968 Z" fill="#EDF8F7" />
        <path d="M 746 0 L 1080 0 L 1080 345 L 918 446 Z" fill="#018A83" />
        <path d="M 925 968 L 1080 968 L 1080 840 Z" fill="#018A83" fillOpacity="0.12" />
      </svg>

      {logoUrl && (
        <div className="hiring-master-logo">
          <img src={logoUrl} alt={brand?.companyName || 'InfiniteTech AI'} className="hiring-master-logo-img" />
        </div>
      )}

      <div className="hiring-master-left">
        <div className="hiring-master-badge">WE ARE HIRING</div>
        <h1 className="hiring-master-title">{jobTitle}</h1>
        <div className="hiring-master-divider" />

        <div className="hiring-master-lead">JOIN OUR TEAM</div>
        {intro && <p className="hiring-master-intro">{intro}</p>}

        {metaPills.length > 0 && (
          <div className="hiring-master-meta-row">
            {metaPills.map((m, idx) => (
              <span key={idx} className="hiring-master-meta-pill">
                {m.text}
              </span>
            ))}
          </div>
        )}

        {skills.length > 0 && (
          <div className="hiring-master-skills-section">
            <div className="hiring-master-skills-label">KEY SKILLS</div>
            <ul className="hiring-master-skills-list">
              {skills.slice(0, 6).map((sk, idx) => (
                <li key={idx} className="hiring-master-skill-item">
                  <span className="hiring-master-check" aria-hidden="true">✓</span>
                  <span className="hiring-master-skill-text">{sk}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {highlights.length > 0 && (
          <ul className="hiring-master-details">
            {highlights.map((text, idx) => (
              <li key={idx} className="hiring-master-detail-item">
                <span className="hiring-master-check" aria-hidden="true">✓</span>
                <span className="hiring-master-detail-text">{text}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Dedicated Application Instructions Section */}
        {(post?.apply_heading !== '' || post?.apply_prompt !== '' || post?.hr_email !== '' || post?.apply_subject_note !== '') && (
          <div className="hiring-master-apply-card">
            {(post?.apply_heading ?? 'HOW TO APPLY') && (
              <div className="hiring-master-apply-heading">
                {post?.apply_heading ?? 'HOW TO APPLY'}
              </div>
            )}
            {(post?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.') && (
              <div className="hiring-master-apply-prompt">
                {post?.apply_prompt ?? 'Interested candidates can share their updated CV/resume with us.'}
              </div>
            )}
            {(post?.hr_email ?? brand?.hrEmail ?? 'hr@infinitetechai.com') && (
              <div className="hiring-master-apply-email">
                {post?.hr_email ?? brand?.hrEmail ?? 'hr@infinitetechai.com'}
              </div>
            )}
            {(post?.apply_subject_note ?? `Send your CV to ${post?.hr_email ?? brand?.hrEmail ?? 'hr@infinitetechai.com'} to apply.`) && (
              <div className="hiring-master-apply-note">
                {post?.apply_subject_note ?? `Send your CV to ${post?.hr_email ?? brand?.hrEmail ?? 'hr@infinitetechai.com'} to apply.`}
              </div>
            )}
          </div>
        )}

        {cta && (
          <div className="hiring-master-cta-inline">
            <button type="button" className="hiring-master-cta-btn" onClick={onCtaClick}>
              {cta}
            </button>
          </div>
        )}
      </div>

      <div className="hiring-master-circle-outer">
        <div className="hiring-master-circle-white">
          <div className="hiring-master-circle-mask">
            {photoUrl && (
              <img
                src={photoUrl}
                alt={jobTitle}
                className="hiring-master-circle-img"
                style={{
                  objectPosition: `${50 - panX * 0.5}% ${50 - panY * 0.5}%`,
                  transform: zoom !== 1 ? `scale(${zoom})` : undefined
                }}
              />
            )}
          </div>
        </div>
      </div>

      <footer className="hiring-master-footer">
        <span className="hiring-master-footer-left">{phone ? `Reach Us: ${phone}` : ''}</span>
        <span className="hiring-master-footer-right">{website}</span>
      </footer>
    </div>
  );
}
