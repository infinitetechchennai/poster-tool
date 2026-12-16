"""
FastAPI Router for Multi-Platform Post Publishing, Scheduling, History, and Retries.
"""

import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from backend.app.db.session import get_db
from backend.app.models.content_v2 import BulkBatchItem, GeneratedContent
from backend.app.services.google_business.oauth_service import google_oauth_service
from backend.app.services.publishing.publisher_service import (
    FACEBOOK_PLATFORM,
    GOOGLE_PLATFORM,
    INSTAGRAM_PLATFORM,
    LINKEDIN_PLATFORM,
    PLATFORM_REQUIREMENTS,
    TWITTER_PLATFORM,
    multi_platform_publisher,
    normalize_platform_key,
)
from backend.app.services.publishing.repository import publishing_repo

router = APIRouter(prefix="/api/publishing", tags=["Multi-Platform Publishing"])

SUPPORTED_PLATFORMS = {
    LINKEDIN_PLATFORM,
    INSTAGRAM_PLATFORM,
    FACEBOOK_PLATFORM,
    TWITTER_PLATFORM,
    GOOGLE_PLATFORM,
}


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


class BulkPublishRequest(BaseModel):
    item_ids: Optional[List[UUID]] = None


@router.get("/platforms/status")
def get_all_platforms_status():
    """Returns real backend OAuth & API connection status for all supported social platforms."""
    statuses: Dict[str, Any] = {
        GOOGLE_PLATFORM: google_oauth_service.get_public_status(),
    }
    for plat_key, meta in PLATFORM_REQUIREMENTS.items():
        conn = publishing_repo.get_connection(plat_key)
        env_ok = all(bool(os.environ.get(k)) for k in meta["env_vars"])
        is_connected = bool(conn and conn.get("status") == "connected" and conn.get("access_token"))
        statuses[plat_key] = {
            "platform": plat_key,
            "name": meta["name"],
            "api": meta["api"],
            "oauth_configured": env_ok,
            "required_env_vars": meta["env_vars"],
            "required_scopes": meta["oauth_scopes"],
            "connected": is_connected,
            "status": conn.get("status", "disconnected") if conn else "disconnected",
            "account_id": conn.get("account_id") if conn else None,
            "account_name": conn.get("account_name") if conn else None,
            "last_error": conn.get("last_error") if conn else None,
        }
    return {"platforms": statuses}


async def _publish_single_batch_item(item: BulkBatchItem, db: Session, is_retry: bool = False) -> Dict[str, Any]:
    if item.publishing_status == "published":
        raise HTTPException(status_code=409, detail=f"Item {item.keyword_id} is already published.")
    if not item.content_id or not item.poster_id:
        raise HTTPException(status_code=400, detail=f"Item {item.keyword_id} does not have a saved poster yet.")

    content = db.execute(
        select(GeneratedContent)
        .options(selectinload(GeneratedContent.versions), selectinload(GeneratedContent.posters))
        .where(GeneratedContent.content_id == item.content_id)
    ).scalar_one_or_none()
    if not content or not content.versions:
        raise HTTPException(status_code=404, detail="Generated content not found.")

    ver = next((v for v in content.versions if v.version_number == content.current_version_number), content.versions[-1])
    poster = next((p for p in content.posters if p.poster_id == item.poster_id), content.posters[0] if content.posters else None)
    if not poster:
        raise HTTPException(status_code=404, detail="Saved poster image not found.")

    platform_key = normalize_platform_key(item.platform)
    if platform_key not in SUPPORTED_PLATFORMS:
        raise HTTPException(status_code=400, detail=f"Unsupported platform '{item.platform}'.")

    caption_parts = [ver.linkedin_caption or ver.description or ver.headline or ""]
    if ver.hashtags:
        tags = " ".join(t if str(t).startswith("#") else f"#{t}" for t in ver.hashtags)
        if tags and tags not in caption_parts[0]:
            caption_parts.append(tags)
    full_caption = "\n\n".join(p for p in caption_parts if p).strip()

    item.publishing_status = "publishing"
    item.updated_at = datetime.now(timezone.utc)
    db.commit()

    pub_post = publishing_repo.create_post(
        {
            "poster_id": str(poster.poster_id),
            "title": ver.headline,
            "content": full_caption,
            "image_url": poster.output_path,
            "platforms": [platform_key],
            "overall_status": "draft",
        }
    )
    result = await multi_platform_publisher.publish_post(
        pub_post["post_id"],
        only_platform=platform_key,
        is_retry=is_retry,
    )
    p_stat = (result.get("platform_statuses") or {}).get(platform_key, {})
    final_status = p_stat.get("status", "failed")

    item.published_post_id = UUID(pub_post["post_id"])
    item.publishing_status = "published" if final_status == "published" else "failed"
    item.external_post_id = p_stat.get("external_post_id")
    item.external_post_url = p_stat.get("external_post_url")
    item.error_message = p_stat.get("error_message")
    item.updated_at = datetime.now(timezone.utc)
    db.commit()

    return {
        "item_id": str(item.item_id),
        "keyword_id": item.keyword_id,
        "platform": item.platform,
        "publishing_status": item.publishing_status,
        "external_post_id": item.external_post_id,
        "external_post_url": item.external_post_url,
        "error_message": item.error_message,
    }


@router.post("/batch-items/{item_id}/publish")
async def publish_batch_item(item_id: UUID, is_retry: bool = Query(False), db: Session = Depends(get_db)):
    item = db.get(BulkBatchItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Batch item not found.")
    return await _publish_single_batch_item(item, db, is_retry=is_retry)


@router.post("/batches/{batch_id}/publish")
async def publish_batch_items(batch_id: UUID, req: BulkPublishRequest, db: Session = Depends(get_db)):
    stmt = select(BulkBatchItem).where(BulkBatchItem.batch_id == batch_id)
    if req.item_ids:
        stmt = stmt.where(BulkBatchItem.item_id.in_(req.item_ids))
    items = db.execute(stmt.order_by(BulkBatchItem.row_number.asc())).scalars().all()
    if not items:
        raise HTTPException(status_code=404, detail="No matching batch items found.")

    results: List[Dict[str, Any]] = []
    for item in items:
        if item.publishing_status == "published":
            results.append({
                "item_id": str(item.item_id),
                "keyword_id": item.keyword_id,
                "platform": item.platform,
                "publishing_status": "published",
                "skipped": True,
            })
            continue
        try:
            res = await _publish_single_batch_item(item, db, is_retry=(item.publishing_status == "failed"))
            results.append(res)
        except HTTPException as exc:
            results.append({
                "item_id": str(item.item_id),
                "keyword_id": item.keyword_id,
                "platform": item.platform,
                "publishing_status": "failed",
                "error_message": exc.detail,
            })
    return {"batch_id": str(batch_id), "results": results}
