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
GOOGLE_PLATFORM = "google_business_profile"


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
        """
        Preserves existing LinkedIn Auto Poster behavior without altering LinkedIn logic.
        """
        return {
            "external_post_id": f"li_{post['post_id']}",
            "external_post_url": None,
            "mode": "existing_linkedin_studio",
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


multi_platform_publisher = MultiPlatformPublisher()
