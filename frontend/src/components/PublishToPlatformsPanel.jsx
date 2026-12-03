import React, { useEffect, useState } from 'react';
import {
  Send,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Globe,
  MapPin,
  Clock,
  ExternalLink
} from 'lucide-react';
import { backendApi } from '../services/backendApi';

const GOOGLE_POST_TYPES = [
  { id: 'STANDARD', label: "What's New / Update" },
  { id: 'OFFER', label: 'Offer' },
  { id: 'EVENT', label: 'Event' }
];

const GOOGLE_CTA_TYPES = [
  { id: 'LEARN_MORE', label: 'Learn More' },
  { id: 'BOOK', label: 'Book' },
  { id: 'ORDER', label: 'Order' },
  { id: 'SHOP', label: 'Shop' },
  { id: 'SIGN_UP', label: 'Sign Up' },
  { id: 'CALL', label: 'Call' }
];

export default function PublishToPlatformsPanel({
  post,
  brand,
  canvasRef,
  onShowToast
}) {
  const [selectedPlatforms, setSelectedPlatforms] = useState({
    linkedin: true,
    google_business_profile: false
  });
  const [googleStatus, setGoogleStatus] = useState(null);
  const [postType, setPostType] = useState('STANDARD');
  const [ctaType, setCtaType] = useState('LEARN_MORE');
  const [websiteUrl, setWebsiteUrl] = useState(() => {
    const raw = brand?.websiteUrl || 'https://infinitetechai.com/';
    return raw.startsWith('http') ? raw : `https://${raw}`;
  });
  const [offerCoupon, setOfferCoupon] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResultPost, setLastResultPost] = useState(null);
  const [retryingPlatform, setRetryingPlatform] = useState(null);

  useEffect(() => {
    backendApi.getGoogleStatus().then(setGoogleStatus);
  }, []);

  const togglePlatform = (platformKey) => {
    setSelectedPlatforms((prev) => ({
      ...prev,
      [platformKey]: !prev[platformKey]
    }));
  };

  const resolveImageForPublish = () => {
    if (post?.uploadedImage && !String(post.uploadedImage).startsWith('data:')) {
      return post.uploadedImage;
    }
    if (post?.imageUrl && !String(post.imageUrl).startsWith('data:')) {
      return post.imageUrl;
    }
    if (canvasRef?.current) {
      try {
        return canvasRef.current.toDataURL('image/png', 0.9);
      } catch {
        return null;
      }
    }
    return null;
  };

  const handlePublishOrSchedule = async () => {
    const platforms = Object.keys(selectedPlatforms).filter((k) => selectedPlatforms[k]);
    if (platforms.length === 0) {
      onShowToast?.({ type: 'error', message: 'Select at least one platform to publish to.' });
      return;
    }

    if (scheduleEnabled && !scheduledDateTime) {
      onShowToast?.({ type: 'error', message: 'Please choose a date and time for scheduled publishing.' });
      return;
    }

    const contentText = (post?.caption || post?.description || post?.headline || '').trim();
    if (!contentText) {
      onShowToast?.({ type: 'error', message: 'Post content cannot be empty.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const scheduledIso = scheduleEnabled ? new Date(scheduledDateTime).toISOString() : null;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

      const payload = {
        poster_id: post?.poster_id || null,
        title: post?.headline || post?.topic || 'InfiniteTech AI Update',
        content: contentText,
        image_url: resolveImageForPublish(),
        website_url: websiteUrl,
        post_type: postType,
        cta_type: ctaType,
        offer_details: postType === 'OFFER' && offerCoupon ? { couponCode: offerCoupon } : {},
        event_details: postType === 'EVENT' ? { title: eventTitle || post?.headline || 'InfiniteTech AI Event' } : {},
        platforms,
        scheduled_at: scheduledIso,
        timezone: tz,
        publish_now: !scheduleEnabled
      };

      const res = await backendApi.createOrPublishPost(payload);
      const created = res.post;
      setLastResultPost(created);

      if (scheduleEnabled) {
        onShowToast?.({ type: 'success', message: 'Post scheduled for selected platforms!' });
      } else if (created.overall_status === 'published') {
        onShowToast?.({ type: 'success', message: 'Published to all selected platforms!' });
      } else if (created.overall_status === 'partially_published') {
        onShowToast?.({ type: 'warning', message: 'Partially published: one platform succeeded, another failed.' });
      } else {
        onShowToast?.({ type: 'error', message: 'Publishing failed. Check platform error details below.' });
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to publish post.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryPlatform = async (platform) => {
    if (!lastResultPost?.post_id) return;
    setRetryingPlatform(platform);
    try {
      const res = await backendApi.retryPostPlatform(lastResultPost.post_id, platform);
      setLastResultPost(res.post);
      const st = res.post?.platform_statuses?.[platform]?.status;
      if (st === 'published') {
        onShowToast?.({ type: 'success', message: `${platform === 'google_business_profile' ? 'Google Business Profile' : 'LinkedIn'} published!` });
      } else {
        onShowToast?.({ type: 'error', message: 'Retry failed. See error details.' });
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Retry failed.' });
    } finally {
      setRetryingPlatform(null);
    }
  };

  const googleSelected = selectedPlatforms.google_business_profile;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-600" />
            <span>Publish To Platforms</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            One post and one image — publish or schedule independently across platforms.
          </p>
        </div>
      </div>

      {/* Platform Selection Checkboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label
          className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
            selectedPlatforms.linkedin
              ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600/20'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <input
            type="checkbox"
            checked={selectedPlatforms.linkedin}
            onChange={() => togglePlatform('linkedin')}
            className="w-4 h-4 text-blue-600 rounded border-slate-300"
          />
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 block">LinkedIn</span>
            <span className="text-[11px] text-slate-500 block">Existing LinkedIn Auto Poster</span>
          </div>
        </label>

        <label
          className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
            selectedPlatforms.google_business_profile
              ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600/20'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <input
            type="checkbox"
            checked={selectedPlatforms.google_business_profile}
            onChange={() => togglePlatform('google_business_profile')}
            className="w-4 h-4 text-emerald-600 rounded border-slate-300"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 truncate">Google Business Profile</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  googleStatus?.connected
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {googleStatus?.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{googleStatus?.location_name || 'Select location in Auto-Posting'}</span>
            </span>
          </div>
        </label>
      </div>

      {/* Google Business Profile Formatting & CTA Options */}
      {googleSelected && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Google Business Profile Options
            </span>
            {googleStatus?.api_access_status && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                API Status: {googleStatus.api_access_status.replace(/_/g, ' ')}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Post Type</label>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
              >
                {GOOGLE_POST_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">CTA Button</label>
              <select
                value={ctaType}
                onChange={(e) => setCtaType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
              >
                {GOOGLE_CTA_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Globe className="w-3 h-3" />
              <span>Website URL (for CTA)</span>
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://infinitetechai.com/"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            />
          </div>

          {postType === 'OFFER' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Coupon Code (Optional)</label>
              <input
                type="text"
                value={offerCoupon}
                onChange={(e) => setOfferCoupon(e.target.value)}
                placeholder="e.g. INFINITE20"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
              />
            </div>
          )}

          {postType === 'EVENT' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Event Title</label>
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="e.g. AI Automation Webinar"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
              />
            </div>
          )}
        </div>
      )}

      {/* Scheduling Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={scheduleEnabled}
            onChange={(e) => setScheduleEnabled(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-slate-300"
          />
          <Calendar className="w-3.5 h-3.5 text-slate-500" />
          <span>Schedule for later</span>
        </label>

        {scheduleEnabled && (
          <input
            type="datetime-local"
            value={scheduledDateTime}
            onChange={(e) => setScheduledDateTime(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white"
          />
        )}
      </div>

      {/* Action Button */}
      <button
        type="button"
        disabled={isSubmitting}
        onClick={handlePublishOrSchedule}
        className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-display font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.99] transition-all disabled:opacity-50"
      >
        {isSubmitting ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : scheduleEnabled ? (
          <Clock className="w-4 h-4" />
        ) : (
          <Send className="w-4 h-4" />
        )}
        <span>
          {isSubmitting
            ? 'Processing...'
            : scheduleEnabled
              ? 'Schedule Post to Selected Platforms'
              : 'Publish Now to Selected Platforms'}
        </span>
      </button>

      {/* Independent Per-Platform Result Feedback */}
      {lastResultPost && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>Publishing Result</span>
            <span className="uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200">
              {lastResultPost.overall_status?.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="space-y-2">
            {(lastResultPost.platforms || []).map((plat) => {
              const pState = lastResultPost.platform_statuses?.[plat] || {};
              const isOk = pState.status === 'published';
              const isFailed = pState.status === 'failed';
              const label = plat === 'google_business_profile' ? 'Google Business Profile' : 'LinkedIn';

              return (
                <div
                  key={plat}
                  className="p-2.5 rounded-lg bg-white border border-slate-200 flex flex-col gap-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-slate-800">
                      {isOk ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : isFailed ? (
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-600" />
                      )}
                      <span>{label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          isOk
                            ? 'bg-emerald-50 text-emerald-700'
                            : isFailed
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {pState.status || 'pending'}
                      </span>

                      {isFailed && (
                        <button
                          type="button"
                          disabled={retryingPlatform === plat}
                          onClick={() => handleRetryPlatform(plat)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                        >
                          <RefreshCw className={`w-3 h-3 ${retryingPlatform === plat ? 'animate-spin' : ''}`} />
                          <span>Retry</span>
                        </button>
                      )}

                      {pState.external_post_url && (
                        <a
                          href={pState.external_post_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-0.5 text-[11px]"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {pState.error_message && (
                    <p className="text-[11px] text-rose-600 bg-rose-50/70 px-2 py-1 rounded border border-rose-100">
                      {pState.error_message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
