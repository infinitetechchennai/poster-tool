"""
FastAPI Router for Google Business Profile OAuth 2.0, Account/Location Selection,
and Content Validation.
"""

from typing import Any, Dict, Optional
from urllib.parse import urlencode

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel

from backend.app.config.settings import settings
from backend.app.services.google_business.api_client import (
    GoogleBusinessAPIError,
    google_business_client,
)
from backend.app.services.google_business.content_formatter import (
    GoogleContentValidationError,
    format_google_local_post,
)
from backend.app.services.google_business.oauth_service import (
    GoogleOAuthError,
    google_oauth_service,
)

router = APIRouter(prefix="/api/google", tags=["Google Business Profile"])


class SelectLocationRequest(BaseModel):
    account_id: str
    account_name: str
    location_id: str
    location_name: str
    location_address: Optional[str] = None


class FormatPreviewRequest(BaseModel):
    title: Optional[str] = None
    content: str
    post_type: str = "STANDARD"
    cta_type: Optional[str] = "LEARN_MORE"
    website_url: Optional[str] = None
    image_url: Optional[str] = None
    offer_details: Optional[Dict[str, Any]] = None
    event_details: Optional[Dict[str, Any]] = None


@router.get("/status")
def get_google_status():
    """Returns sanitized Google Business Profile connection & API access status."""
    return google_oauth_service.get_public_status()


@router.get("/oauth/start")
def start_google_oauth():
    """Generates the official Google OAuth 2.0 consent URL."""
    try:
        return google_oauth_service.create_authorization_url()
    except GoogleOAuthError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/oauth/callback")
async def google_oauth_callback(
    code: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    error: Optional[str] = Query(None),
):
    """Handles Google OAuth 2.0 redirect callback and stores tokens securely on backend."""
    frontend_base = settings.FRONTEND_URL.rstrip("/")
    if error:
        qs = urlencode({"google_oauth": "error", "message": error})
        return RedirectResponse(url=f"{frontend_base}/?{qs}")
    if not code:
        qs = urlencode({"google_oauth": "error", "message": "Missing authorization code"})
        return RedirectResponse(url=f"{frontend_base}/?{qs}")

    try:
        await google_oauth_service.exchange_code_for_tokens(code=code, state=state)
        qs = urlencode({"google_oauth": "success"})
        return RedirectResponse(url=f"{frontend_base}/?{qs}")
    except GoogleOAuthError as exc:
        qs = urlencode({"google_oauth": "error", "message": str(exc)})
        return RedirectResponse(url=f"{frontend_base}/?{qs}")


@router.post("/disconnect")
async def disconnect_google():
    """Revokes Google OAuth token and disconnects the account."""
    status = await google_oauth_service.disconnect()
    return {"status": "disconnected", "connection": status}


@router.get("/accounts")
async def list_google_accounts():
    """Retrieves authorized Google Business Profile accounts."""
    try:
        accounts = await google_business_client.list_accounts()
        return {"accounts": accounts}
    except GoogleOAuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    except GoogleBusinessAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"message": str(exc), "error_code": exc.error_code})


@router.get("/accounts/{account_id}/locations")
async def list_google_locations(account_id: str):
    """Retrieves business locations for the specified Google Business Profile account."""
    try:
        locations = await google_business_client.list_locations(account_id)
        return {"locations": locations}
    except GoogleOAuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    except GoogleBusinessAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"message": str(exc), "error_code": exc.error_code})


@router.post("/location/select")
def select_google_location(req: SelectLocationRequest):
    """Saves the selected Google Business Profile account ID and location ID."""
    status = google_business_client.select_location(
        account_id=req.account_id,
        account_name=req.account_name,
        location_id=req.location_id,
        location_name=req.location_name,
        location_address=req.location_address,
    )
    return {"status": "selected", "connection": status}


@router.post("/format-preview")
def preview_google_payload(req: FormatPreviewRequest):
    """Formats and validates a post for Google Business Profile without publishing."""
    try:
        payload = format_google_local_post(
            content=req.content,
            title=req.title,
            post_type=req.post_type,
            cta_type=req.cta_type,
            website_url=req.website_url,
            image_url=req.image_url,
            offer_details=req.offer_details,
            event_details=req.event_details,
        )
        return {"valid": True, "payload": payload}
    except GoogleContentValidationError as exc:
        return {"valid": False, "error_code": exc.error_code, "message": str(exc)}
