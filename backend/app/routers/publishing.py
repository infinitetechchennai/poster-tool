"""
FastAPI Router for Multi-Platform Post Publishing, Scheduling, History, and Retries.
"""

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from backend.app.services.publishing.publisher_service import (
    GOOGLE_PLATFORM,
    LINKEDIN_PLATFORM,
    multi_platform_publisher,
)
from backend.app.services.publishing.repository import publishing_repo

router = APIRouter(prefix="/api/publishing", tags=["Multi-Platform Publishing"])

SUPPORTED_PLATFORMS = {LINKEDIN_PLATFORM, GOOGLE_PLATFORM}


class CreateMultiPlatformPostRequest(BaseModel):
    poster_id: Optional[str] = None
    title: Optional[str] = None
    content: str
    image_url: Optional[str] = None
    website_url: Optional[str] = None
    post_type: str = "STANDARD"
    cta_type: Optional[str] = "LEARN_MORE"
    offer_details: Optional[Dict[str, Any]] = None
    event_details: Optional[Dict[str, Any]] = None
    platforms: List[str] = Field(default_factory=lambda: [LINKEDIN_PLATFORM])
    scheduled_at: Optional[str] = None
    timezone: str = "Asia/Kolkata"
    publish_now: bool = False


@router.post("/posts")
async def create_or_publish_post(req: CreateMultiPlatformPostRequest):
    """Creates a multi-platform post, optionally publishing immediately or scheduling."""
    clean_platforms = [p for p in dict.fromkeys(req.platforms) if p in SUPPORTED_PLATFORMS]
    if not clean_platforms:
        raise HTTPException(status_code=400, detail="Select at least one supported platform (linkedin, google_business_profile).")

    overall_status = "scheduled" if req.scheduled_at and not req.publish_now else "draft"
    post = publishing_repo.create_post(
        {
            "poster_id": req.poster_id,
            "title": req.title,
            "content": req.content,
            "image_url": req.image_url,
            "website_url": req.website_url,
            "post_type": req.post_type,
            "cta_type": req.cta_type,
            "offer_details": req.offer_details or {},
            "event_details": req.event_details or {},
            "platforms": clean_platforms,
            "scheduled_at": req.scheduled_at,
            "timezone": req.timezone,
            "overall_status": overall_status,
        }
    )

    if req.publish_now:
        post = await multi_platform_publisher.publish_post(post["post_id"])

    return {"post": post}


@router.get("/posts")
def list_published_posts(limit: int = Query(50, ge=1, le=200)):
    """Lists multi-platform posts with independent per-platform statuses."""
    posts = publishing_repo.list_posts(limit=limit)
    return {"total": len(posts), "posts": posts}


@router.get("/posts/{post_id}")
def get_published_post(post_id: str):
    post = publishing_repo.get_post(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    return {"post": post}


@router.post("/posts/{post_id}/publish")
async def publish_existing_post(post_id: str):
    """Publishes a draft or scheduled post immediately across its selected platforms."""
    post = publishing_repo.get_post(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    updated = await multi_platform_publisher.publish_post(post_id)
    return {"post": updated}


@router.post("/posts/{post_id}/retry/{platform}")
async def retry_failed_platform(post_id: str, platform: str):
    """
    Retries publishing ONLY for the specified failed platform.
    Already-published platforms (e.g., LinkedIn) are never republished.
    """
    if platform not in SUPPORTED_PLATFORMS:
        raise HTTPException(status_code=400, detail=f"Unsupported platform '{platform}'.")
    post = publishing_repo.get_post(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if platform not in (post.get("platforms") or []):
        raise HTTPException(status_code=400, detail=f"Platform '{platform}' is not targeted by this post.")

    updated = await multi_platform_publisher.publish_post(
        post_id,
        only_platform=platform,
        is_retry=True,
    )
    return {"post": updated}
