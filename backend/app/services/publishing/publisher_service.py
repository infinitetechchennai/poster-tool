"""
Independent Multi-Platform Publishing Service.
Processes LinkedIn and Google Business Profile independently, prevents duplicate
publishing, and supports single-platform retries without re-posting successful platforms.
"""

import base64
import logging
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Dict, List, Optional

import httpx

from backend.app.config.settings import settings
from backend.app.services.google_business.api_client import (
    GoogleBusinessAPIClient,
    GoogleBusinessAPIError,
    google_business_client,
)
from backend.app.services.google_business.content_formatter import (
    GoogleContentValidationError,
    format_google_local_post,
)
from backend.app.services.publishing.repository import PublishingRepository, publishing_repo

logger = logging.getLogger(__name__)

LINKEDIN_PLATFORM = "linkedin"
INSTAGRAM_PLATFORM = "instagram"
FACEBOOK_PLATFORM = "facebook"
TWITTER_PLATFORM = "twitter"
GOOGLE_PLATFORM = "google_business_profile"

PLATFORM_REQUIREMENTS: Dict[str, Dict[str, Any]] = {
    "linkedin": {
        "name": "LinkedIn",
        "api": "LinkedIn Posts & Images REST API (/rest/images, /rest/posts)",
        "oauth_scopes": ["openid", "profile", "w_member_social", "w_organization_social"],
        "env_vars": ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
    },
    "instagram": {
        "name": "Instagram",
        "api": "Meta Instagram Graph API (/{ig_user_id}/media, /{ig_user_id}/media_publish)",
        "oauth_scopes": ["instagram_basic", "instagram_content_publish", "pages_show_list"],
        "env_vars": ["META_APP_ID", "META_APP_SECRET", "PUBLIC_BASE_URL"],
    },
    "facebook": {
        "name": "Facebook",
        "api": "Meta Pages Graph API (/{page_id}/photos)",
        "oauth_scopes": ["pages_manage_posts", "pages_read_engagement"],
        "env_vars": ["META_APP_ID", "META_APP_SECRET"],
    },
    "twitter": {
        "name": "X (Twitter)",
        "api": "X API v2 + v1.1 Media Upload (media/upload.json, /2/tweets)",
        "oauth_scopes": ["tweet.read", "tweet.write", "users.read", "offline.access"],
        "env_vars": ["X_CLIENT_ID", "X_CLIENT_SECRET"],
    },
}


def normalize_platform_key(raw: Optional[str]) -> str:
    low = (raw or "").strip().lower()
    if low in ("x", "x (twitter)", "twitter", "x/twitter"):
        return TWITTER_PLATFORM
    if low in ("ig", "instagram"):
        return INSTAGRAM_PLATFORM
    if low in ("fb", "facebook"):
        return FACEBOOK_PLATFORM
    if low in ("li", "linkedin"):
        return LINKEDIN_PLATFORM
    if low in ("google", "gbp", "google_business_profile", "google business profile"):
        return GOOGLE_PLATFORM
    return low


def compute_overall_status(platforms: List[str], platform_statuses: Dict[str, Dict[str, Any]]) -> str:
    if not platforms:
        return "draft"
    statuses = [platform_statuses.get(p, {}).get("status", "draft") for p in platforms]
    if all(s == "published" for s in statuses):
        return "published"
    if all(s == "failed" for s in statuses):
        return "failed"
    if all(s == "scheduled" for s in statuses):
        return "scheduled"
    if any(s == "published" for s in statuses):
        return "partially_published"
    if any(s == "publishing" for s in statuses):
        return "publishing"
    return statuses[0] if statuses else "draft"


class MultiPlatformPublisher:
    """Orchestrates independent publishing across LinkedIn and Google Business Profile."""

    def __init__(
        self,
        repo: Optional[PublishingRepository] = None,
        google_client: Optional[GoogleBusinessAPIClient] = None,
        linkedin_publisher: Optional[Callable[[Dict[str, Any]], Awaitable[Dict[str, Any]]]] = None,
    ):
        self.repo = repo or publishing_repo
        self.google_client = google_client or google_business_client
        self.linkedin_publisher = linkedin_publisher or self._default_linkedin_publisher

    async def _default_linkedin_publisher(self, post: Dict[str, Any]) -> Dict[str, Any]:
        """Publishes to LinkedIn via the official REST API using stored OAuth credentials."""
        conn = self.repo.get_connection(LINKEDIN_PLATFORM)
        token = conn.get("access_token") if conn else None
        author_urn = conn.get("account_id") if conn else None
        if not conn or conn.get("status") != "connected" or not token or not author_urn:
            raise RuntimeError(
                "LinkedIn account is not connected. Configure LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET "
                "and authorize a LinkedIn profile/page (w_member_social / w_organization_social)."
            )

        resolved_img = self._resolve_image_for_google(post.get("image_url"))
        headers = {
            "Authorization": f"Bearer {token}",
            "LinkedIn-Version": "202405",
            "X-Restli-Protocol-Version": "2.0.0",
        }
        image_urn: Optional[str] = None
        async with httpx.AsyncClient(timeout=30.0) as client:
            if resolved_img["local_path"] and os.path.isfile(resolved_img["local_path"]):
                init_resp = await client.post(
                    "https://api.linkedin.com/rest/images?action=initializeUpload",
                    headers={**headers, "Content-Type": "application/json"},
                    json={"initializeUploadRequest": {"owner": author_urn}},
                )
                if init_resp.status_code not in (200, 201):
                    raise RuntimeError(f"LinkedIn image upload init failed ({init_resp.status_code}): {init_resp.text[:250]}")
                init_val = init_resp.json().get("value", {})
                upload_url = init_val.get("uploadUrl")
                image_urn = init_val.get("image")
                if upload_url:
                    with open(resolved_img["local_path"], "rb") as img_f:
                        put_resp = await client.put(
                            upload_url,
                            content=img_f.read(),
                            headers={"Authorization": f"Bearer {token}", "Content-Type": "image/png"},
                        )
                    if put_resp.status_code not in (200, 201):
                        raise RuntimeError(f"LinkedIn image binary upload failed ({put_resp.status_code})")

            post_body: Dict[str, Any] = {
                "author": author_urn,
                "commentary": post.get("content", ""),
                "visibility": "PUBLIC",
                "distribution": {"feedDistribution": "MAIN_FEED", "targetEntities": [], "thirdPartyDistributionChannels": []},
                "lifecycleState": "PUBLISHED",
                "isReshareDisabledByAuthor": False,
            }
            if image_urn:
                post_body["content"] = {"media": {"title": post.get("title") or "PostCraft AI", "id": image_urn}}

            resp = await client.post(
                "https://api.linkedin.com/rest/posts",
                headers={**headers, "Content-Type": "application/json"},
                json=post_body,
            )
            if resp.status_code not in (200, 201):
                raise RuntimeError(f"LinkedIn post publish failed ({resp.status_code}): {resp.text[:250]}")
            post_urn = resp.headers.get("x-restli-id") or resp.json().get("id") if resp.content else resp.headers.get("x-restli-id")
            return {
                "external_post_id": post_urn,
                "external_post_url": f"https://www.linkedin.com/feed/update/{post_urn}" if post_urn else None,
                "mode": "linkedin_rest_api",
            }

    def _resolve_image_for_google(self, image_url: Optional[str]) -> Dict[str, Optional[str]]:
        """
        Reuses the existing uploaded/rendered image without creating duplicates.
        Resolves local paths for validation and builds HTTPS URL via PUBLIC_BASE_URL if needed.
        """
        if not image_url:
            return {"public_url": None, "local_path": None}

        raw = str(image_url).strip()
        local_path: Optional[str] = None

        if raw.startswith("data:image/") and "base64," in raw:
            # Persist once into existing OUTPUT_DIR so we have a stable URL
            ext = ".jpg" if "image/jpeg" in raw[:30] else ".png"
            os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
            filename = f"post_media_{uuid.uuid4().hex[:10]}{ext}"
            local_path = os.path.join(settings.OUTPUT_DIR, filename)
            b64_data = raw.split("base64,", 1)[1]
            with open(local_path, "wb") as f:
                f.write(base64.b64decode(b64_data))
            raw = f"/output_posters/{filename}"

        if raw.startswith("/output_posters/"):
            local_path = os.path.join(settings.OUTPUT_DIR, os.path.basename(raw))
        elif raw.startswith("/assets/"):
            rel = raw[len("/assets/"):].lstrip("/")
            local_path = os.path.join(settings.ASSETS_DIR, rel)
        elif raw.startswith("/images_ai/"):
            rel = raw[len("/images_ai/"):].lstrip("/")
            local_path = os.path.join(settings.BASE_DIR, "frontend", "public", "images_ai", rel)

        if raw.startswith("/") and settings.PUBLIC_BASE_URL:
            public_url = f"{settings.PUBLIC_BASE_URL.rstrip('/')}{raw}"
        else:
            public_url = raw

        return {"public_url": public_url, "local_path": local_path}

    async def publish_post(
        self,
        post_id: str,
        *,
        only_platform: Optional[str] = None,
        is_retry: bool = False,
    ) -> Dict[str, Any]:
        post = self.repo.get_post(post_id)
        if not post:
            raise ValueError(f"Post '{post_id}' not found.")

        platforms: List[str] = post.get("platforms") or []
        target_platforms = [only_platform] if only_platform else platforms

        for platform in target_platforms:
            if platform not in platforms:
                continue

            current_status = (post.get("platform_statuses") or {}).get(platform, {}).get("status")
            # Duplicate-publish prevention: never republish an already published platform
            if current_status == "published":
                logger.info("Skipping %s for post %s: already published.", platform, post_id)
                continue

            self.repo.upsert_platform_status(
                post_id,
                platform,
                status="publishing",
                error_message=None,
                error_code=None,
                increment_retry=is_retry,
            )

            if platform == LINKEDIN_PLATFORM:
                await self._publish_linkedin(post)
            elif platform == GOOGLE_PLATFORM:
                await self._publish_google(post)
            elif platform == FACEBOOK_PLATFORM:
                await self._publish_facebook(post)
            elif platform == INSTAGRAM_PLATFORM:
                await self._publish_instagram(post)
            elif platform == TWITTER_PLATFORM:
                await self._publish_twitter(post)
            else:
                self.repo.upsert_platform_status(
                    post_id,
                    platform,
                    status="failed",
                    error_message=f"Unsupported platform '{platform}'",
                    error_code="UNSUPPORTED_PLATFORM",
                )

        updated = self.repo.get_post(post_id)
        assert updated is not None
        overall = compute_overall_status(updated["platforms"], updated["platform_statuses"])
        self.repo.update_post_overall_status(post_id, overall)
        return self.repo.get_post(post_id)  # type: ignore

    async def _publish_linkedin(self, post: Dict[str, Any]) -> None:
        post_id = post["post_id"]
        try:
            res = await self.linkedin_publisher(post)
            self.repo.upsert_platform_status(
                post_id,
                LINKEDIN_PLATFORM,
                status="published",
                external_post_id=res.get("external_post_id"),
                external_post_url=res.get("external_post_url"),
                formatted_payload={"content": post.get("content"), "image_url": post.get("image_url")},
                published_at=datetime.now(timezone.utc),
                error_message=None,
                error_code=None,
            )
        except Exception as exc:
            logger.error("LinkedIn publishing failed for post %s: %s", post_id, exc)
            self.repo.upsert_platform_status(
                post_id,
                LINKEDIN_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code="LINKEDIN_PUBLISH_ERROR",
            )

    async def _publish_google(self, post: Dict[str, Any]) -> None:
        post_id = post["post_id"]
        resolved_img = self._resolve_image_for_google(post.get("image_url"))
        try:
            payload = format_google_local_post(
                content=post.get("content", ""),
                title=post.get("title"),
                post_type=post.get("post_type", "STANDARD"),
                cta_type=post.get("cta_type", "LEARN_MORE"),
                website_url=post.get("website_url"),
                image_url=resolved_img["public_url"],
                local_image_path=resolved_img["local_path"],
                offer_details=post.get("offer_details"),
                event_details=post.get("event_details"),
            )
            api_resp = await self.google_client.create_local_post(payload)
            self.repo.upsert_platform_status(
                post_id,
                GOOGLE_PLATFORM,
                status="published",
                external_post_id=api_resp.get("name"),
                external_post_url=api_resp.get("searchUrl"),
                formatted_payload=payload,
                published_at=datetime.now(timezone.utc),
                error_message=None,
                error_code=None,
            )
        except GoogleContentValidationError as exc:
            self.repo.upsert_platform_status(
                post_id,
                GOOGLE_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code=exc.error_code,
            )
        except GoogleBusinessAPIError as exc:
            self.repo.upsert_platform_status(
                post_id,
                GOOGLE_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code=exc.error_code,
            )
        except Exception as exc:
            logger.error("Unexpected Google publishing error for post %s: %s", post_id, exc)
            self.repo.upsert_platform_status(
                post_id,
                GOOGLE_PLATFORM,
                status="failed",
                error_message=f"Unexpected error publishing to Google Business Profile: {exc}",
                error_code="UNEXPECTED_ERROR",
            )

    async def _publish_facebook(self, post: Dict[str, Any]) -> None:
        post_id = post["post_id"]
        try:
            conn = self.repo.get_connection(FACEBOOK_PLATFORM)
            token = conn.get("access_token") if conn else None
            page_id = conn.get("account_id") if conn else None
            if not conn or conn.get("status") != "connected" or not token or not page_id:
                raise RuntimeError(
                    "Facebook Page is not connected. Configure META_APP_ID / META_APP_SECRET "
                    "and authorize a Facebook Page with pages_manage_posts permission."
                )
            resolved_img = self._resolve_image_for_google(post.get("image_url"))
            async with httpx.AsyncClient(timeout=30.0) as client:
                if resolved_img["local_path"] and os.path.isfile(resolved_img["local_path"]):
                    with open(resolved_img["local_path"], "rb") as img_f:
                        resp = await client.post(
                            f"https://graph.facebook.com/v19.0/{page_id}/photos",
                            data={"caption": post.get("content", ""), "access_token": token},
                            files={"source": ("poster.png", img_f, "image/png")},
                        )
                else:
                    resp = await client.post(
                        f"https://graph.facebook.com/v19.0/{page_id}/feed",
                        data={"message": post.get("content", ""), "access_token": token},
                    )
                if resp.status_code not in (200, 201):
                    raise RuntimeError(f"Facebook Graph API error ({resp.status_code}): {resp.text[:250]}")
                data = resp.json()
                ext_id = data.get("post_id") or data.get("id")
                self.repo.upsert_platform_status(
                    post_id,
                    FACEBOOK_PLATFORM,
                    status="published",
                    external_post_id=ext_id,
                    external_post_url=f"https://www.facebook.com/{ext_id}" if ext_id else None,
                    formatted_payload={"caption": post.get("content")},
                    published_at=datetime.now(timezone.utc),
                    error_message=None,
                    error_code=None,
                )
        except Exception as exc:
            self.repo.upsert_platform_status(
                post_id,
                FACEBOOK_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code="FACEBOOK_PUBLISH_ERROR",
            )

    async def _publish_instagram(self, post: Dict[str, Any]) -> None:
        post_id = post["post_id"]
        try:
            conn = self.repo.get_connection(INSTAGRAM_PLATFORM)
            token = conn.get("access_token") if conn else None
            ig_user_id = conn.get("account_id") if conn else None
            if not conn or conn.get("status") != "connected" or not token or not ig_user_id:
                raise RuntimeError(
                    "Instagram Business account is not connected. Configure META_APP_ID / META_APP_SECRET "
                    "and authorize an Instagram Business account (instagram_basic, instagram_content_publish)."
                )
            resolved_img = self._resolve_image_for_google(post.get("image_url"))
            public_url = resolved_img.get("public_url") or ""
            if not public_url.startswith("https://"):
                raise RuntimeError(
                    "Instagram Graph API requires a publicly reachable HTTPS image_url (configure PUBLIC_BASE_URL)."
                )
            async with httpx.AsyncClient(timeout=30.0) as client:
                c_resp = await client.post(
                    f"https://graph.facebook.com/v19.0/{ig_user_id}/media",
                    data={"image_url": public_url, "caption": post.get("content", ""), "access_token": token},
                )
                if c_resp.status_code not in (200, 201):
                    raise RuntimeError(f"Instagram container creation failed ({c_resp.status_code}): {c_resp.text[:250]}")
                creation_id = c_resp.json().get("id")
                p_resp = await client.post(
                    f"https://graph.facebook.com/v19.0/{ig_user_id}/media_publish",
                    data={"creation_id": creation_id, "access_token": token},
                )
                if p_resp.status_code not in (200, 201):
                    raise RuntimeError(f"Instagram media_publish failed ({p_resp.status_code}): {p_resp.text[:250]}")
                media_id = p_resp.json().get("id")
                self.repo.upsert_platform_status(
                    post_id,
                    INSTAGRAM_PLATFORM,
                    status="published",
                    external_post_id=media_id,
                    external_post_url=None,
                    formatted_payload={"image_url": public_url, "caption": post.get("content")},
                    published_at=datetime.now(timezone.utc),
                    error_message=None,
                    error_code=None,
                )
        except Exception as exc:
            self.repo.upsert_platform_status(
                post_id,
                INSTAGRAM_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code="INSTAGRAM_PUBLISH_ERROR",
            )

    async def _publish_twitter(self, post: Dict[str, Any]) -> None:
        post_id = post["post_id"]
        try:
            conn = self.repo.get_connection(TWITTER_PLATFORM)
            token = conn.get("access_token") if conn else None
            if not conn or conn.get("status") != "connected" or not token:
                raise RuntimeError(
                    "X (Twitter) account is not connected. Configure X_CLIENT_ID / X_CLIENT_SECRET "
                    "and authorize an X account with tweet.write and users.read permissions."
                )
            resolved_img = self._resolve_image_for_google(post.get("image_url"))
            media_id: Optional[str] = None
            async with httpx.AsyncClient(timeout=30.0) as client:
                if resolved_img["local_path"] and os.path.isfile(resolved_img["local_path"]):
                    with open(resolved_img["local_path"], "rb") as img_f:
                        m_resp = await client.post(
                            "https://upload.twitter.com/1.1/media/upload.json",
                            headers={"Authorization": f"Bearer {token}"},
                            files={"media": ("poster.png", img_f, "image/png")},
                        )
                    if m_resp.status_code not in (200, 201):
                        raise RuntimeError(f"X media upload failed ({m_resp.status_code}): {m_resp.text[:250]}")
                    media_id = m_resp.json().get("media_id_string")

                payload: Dict[str, Any] = {"text": (post.get("content") or "")[:280]}
                if media_id:
                    payload["media"] = {"media_ids": [media_id]}
                t_resp = await client.post(
                    "https://api.twitter.com/2/tweets",
                    headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                    json=payload,
                )
                if t_resp.status_code not in (200, 201):
                    raise RuntimeError(f"X tweet creation failed ({t_resp.status_code}): {t_resp.text[:250]}")
                tweet_id = t_resp.json().get("data", {}).get("id")
                self.repo.upsert_platform_status(
                    post_id,
                    TWITTER_PLATFORM,
                    status="published",
                    external_post_id=tweet_id,
                    external_post_url=f"https://x.com/i/web/status/{tweet_id}" if tweet_id else None,
                    formatted_payload=payload,
                    published_at=datetime.now(timezone.utc),
                    error_message=None,
                    error_code=None,
                )
        except Exception as exc:
            self.repo.upsert_platform_status(
                post_id,
                TWITTER_PLATFORM,
                status="failed",
                error_message=str(exc),
                error_code="TWITTER_PUBLISH_ERROR",
            )


multi_platform_publisher = MultiPlatformPublisher()
