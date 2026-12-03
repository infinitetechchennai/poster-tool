"""
Official Google Business Profile OAuth 2.0 Service.
Handles authorization URLs, token exchange, refresh token management,
revocation, and sanitized status reporting (never exposing tokens).
"""

import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
from urllib.parse import urlencode

import httpx

from backend.app.config.settings import settings
from backend.app.services.publishing.repository import PublishingRepository, publishing_repo

logger = logging.getLogger(__name__)

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"
PLATFORM_KEY = "google_business_profile"


class GoogleOAuthError(Exception):
    def __init__(self, message: str, error_code: str = "OAUTH_ERROR"):
        super().__init__(message)
        self.error_code = error_code


class GoogleOAuthService:
    """Manages Google OAuth 2.0 credentials securely on the backend."""

    def __init__(self, repo: Optional[PublishingRepository] = None):
        self.repo = repo or publishing_repo
        self._pending_states: Dict[str, datetime] = {}

    def is_oauth_configured(self) -> bool:
        return bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)

    def create_authorization_url(self) -> Dict[str, str]:
        if not self.is_oauth_configured():
            raise GoogleOAuthError(
                "Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured on the backend.",
                error_code="OAUTH_NOT_CONFIGURED",
            )
        state = secrets.token_urlsafe(24)
        self._pending_states[state] = datetime.now(timezone.utc) + timedelta(minutes=15)

        params = {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            "response_type": "code",
            "scope": settings.GOOGLE_OAUTH_SCOPES,
            "access_type": "offline",
            "prompt": "consent",
            "include_granted_scopes": "true",
            "state": state,
        }
        return {"auth_url": f"{GOOGLE_AUTH_URL}?{urlencode(params)}", "state": state}

    def verify_state(self, state: Optional[str]) -> bool:
        if not state:
            return False
        exp = self._pending_states.pop(state, None)
        if exp is None:
            return False
        return datetime.now(timezone.utc) <= exp

    async def exchange_code_for_tokens(self, code: str, state: Optional[str] = None) -> Dict[str, Any]:
        if not self.is_oauth_configured():
            raise GoogleOAuthError(
                "Google OAuth credentials are not configured on the backend.",
                error_code="OAUTH_NOT_CONFIGURED",
            )
        if state is not None and not self.verify_state(state):
            raise GoogleOAuthError("Invalid or expired OAuth state parameter.", error_code="INVALID_STATE")

        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
            )
            if resp.status_code != 200:
                err_json = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
                desc = err_json.get("error_description") or err_json.get("error") or "Token exchange failed"
                self.repo.upsert_connection(
                    PLATFORM_KEY,
                    {"status": "error", "api_access_status": "error", "last_error": desc},
                )
                raise GoogleOAuthError(f"Google OAuth token exchange failed: {desc}", error_code="TOKEN_EXCHANGE_FAILED")

            token_data = resp.json()
            access_token = token_data.get("access_token")
            refresh_token = token_data.get("refresh_token")
            expires_in = int(token_data.get("expires_in", 3600))
            expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)

            # Fetch authenticated user email for display
            google_email = None
            try:
                u_resp = await client.get(
                    GOOGLE_USERINFO_URL,
                    headers={"Authorization": f"Bearer {access_token}"},
                )
                if u_resp.status_code == 200:
                    google_email = u_resp.json().get("email")
            except Exception:
                pass

        self.repo.upsert_connection(
            PLATFORM_KEY,
            {
                "status": "connected",
                "api_access_status": "pending_verification",
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_expires_at": expires_at.isoformat(),
                "scopes": token_data.get("scope", settings.GOOGLE_OAUTH_SCOPES),
                "google_email": google_email,
                "last_error": None,
                "connected_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        return self.get_public_status()

    async def refresh_access_token(self) -> str:
        conn = self.repo.get_connection(PLATFORM_KEY)
        if not conn or not conn.get("refresh_token"):
            self.repo.upsert_connection(
                PLATFORM_KEY,
                {
                    "status": "expired",
                    "last_error": "Missing refresh token. Please reconnect your Google account.",
                },
            )
            raise GoogleOAuthError(
                "Missing Google refresh token. Please reconnect your Google Business Profile account.",
                error_code="MISSING_REFRESH_TOKEN",
            )

        if not self.is_oauth_configured():
            raise GoogleOAuthError(
                "Google OAuth credentials are not configured on the backend.",
                error_code="OAUTH_NOT_CONFIGURED",
            )

        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "refresh_token": conn["refresh_token"],
                    "grant_type": "refresh_token",
                },
            )
            if resp.status_code != 200:
                err_json = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
                desc = err_json.get("error_description") or err_json.get("error") or "Token refresh failed"
                self.repo.upsert_connection(
                    PLATFORM_KEY,
                    {"status": "expired", "last_error": f"Token refresh failed: {desc}"},
                )
                raise GoogleOAuthError(
                    f"Google access token expired and refresh failed: {desc}",
                    error_code="TOKEN_REFRESH_FAILED",
                )

            data = resp.json()
            new_token = data["access_token"]
            expires_in = int(data.get("expires_in", 3600))
            expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)

            self.repo.upsert_connection(
                PLATFORM_KEY,
                {
                    "status": "connected",
                    "access_token": new_token,
                    "token_expires_at": expires_at.isoformat(),
                    "last_error": None,
                },
            )
            return new_token

    async def get_valid_access_token(self, force_refresh: bool = False) -> str:
        conn = self.repo.get_connection(PLATFORM_KEY)
        if not conn or conn.get("status") == "disconnected" or not conn.get("access_token"):
            raise GoogleOAuthError(
                "Google Business Profile account is not connected.",
                error_code="NOT_CONNECTED",
            )

        if force_refresh:
            return await self.refresh_access_token()

        expires_raw = conn.get("token_expires_at")
        if expires_raw:
            try:
                exp_dt = datetime.fromisoformat(str(expires_raw).replace("Z", "+00:00"))
                if exp_dt.tzinfo is None:
                    exp_dt = exp_dt.replace(tzinfo=timezone.utc)
                if datetime.now(timezone.utc) >= exp_dt - timedelta(seconds=60):
                    return await self.refresh_access_token()
            except ValueError:
                pass

        return conn["access_token"]

    async def disconnect(self) -> Dict[str, Any]:
        conn = self.repo.get_connection(PLATFORM_KEY)
        token_to_revoke = conn.get("refresh_token") or conn.get("access_token") if conn else None
        if token_to_revoke:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    await client.post(GOOGLE_REVOKE_URL, params={"token": token_to_revoke})
            except Exception as exc:
                logger.warning("Best-effort Google token revocation failed: %s", exc)
        self.repo.delete_connection(PLATFORM_KEY)
        return self.get_public_status()

    def get_public_status(self) -> Dict[str, Any]:
        """Returns sanitized connection status with ZERO token or secret leakage."""
        conn = self.repo.get_connection(PLATFORM_KEY)
        configured = self.is_oauth_configured()
        if not conn:
            return {
                "platform": PLATFORM_KEY,
                "oauth_configured": configured,
                "connected": False,
                "status": "disconnected",
                "api_access_status": "not_configured" if not configured else "not_connected",
                "google_email": None,
                "account_id": None,
                "account_name": None,
                "location_id": None,
                "location_name": None,
                "location_address": None,
                "last_error": None,
                "connected_at": None,
            }
        return {
            "platform": PLATFORM_KEY,
            "oauth_configured": configured,
            "connected": conn.get("status") == "connected",
            "status": conn.get("status", "disconnected"),
            "api_access_status": conn.get("api_access_status", "pending_verification"),
            "google_email": conn.get("google_email"),
            "account_id": conn.get("account_id"),
            "account_name": conn.get("account_name"),
            "location_id": conn.get("location_id"),
            "location_name": conn.get("location_name"),
            "location_address": conn.get("location_address"),
            "last_error": conn.get("last_error"),
            "connected_at": conn.get("connected_at"),
        }


google_oauth_service = GoogleOAuthService()
