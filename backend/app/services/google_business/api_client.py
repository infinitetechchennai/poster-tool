"""
Official Google Business Profile API Client.
Implements:
- My Business Account Management API v1 (accounts.list)
- My Business Business Information API v1 (accounts.locations.list)
- My Business API v4 (accounts.locations.localPosts.create)
"""

import logging
from typing import Any, Dict, List, Optional

import httpx

from backend.app.services.google_business.oauth_service import (
    PLATFORM_KEY,
    GoogleOAuthError,
    GoogleOAuthService,
    google_oauth_service,
)
from backend.app.services.publishing.repository import PublishingRepository, publishing_repo

logger = logging.getLogger(__name__)

ACCOUNTS_BASE_URL = "https://mybusinessaccountmanagement.googleapis.com/v1"
LOCATIONS_BASE_URL = "https://mybusinessbusinessinformation.googleapis.com/v1"
LOCAL_POSTS_BASE_URL = "https://mybusiness.googleapis.com/v4"


class GoogleBusinessAPIError(Exception):
    def __init__(self, message: str, error_code: str = "GOOGLE_API_ERROR", status_code: int = 500):
        super().__init__(message)
        self.error_code = error_code
        self.status_code = status_code


class GoogleBusinessAPIClient:
    """HTTP client for official Google Business Profile REST APIs."""

    def __init__(
        self,
        oauth_service: Optional[GoogleOAuthService] = None,
        repo: Optional[PublishingRepository] = None,
    ):
        self.oauth = oauth_service or google_oauth_service
        self.repo = repo or publishing_repo

    async def _request(
        self,
        method: str,
        url: str,
        *,
        params: Optional[Dict[str, Any]] = None,
        json_body: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        token = await self.oauth.get_valid_access_token()
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.request(
                method,
                url,
                params=params,
                json=json_body,
                headers={"Authorization": f"Bearer {token}"},
            )
            if resp.status_code == 401:
                # Refresh token once and retry
                token = await self.oauth.get_valid_access_token(force_refresh=True)
                resp = await client.request(
                    method,
                    url,
                    params=params,
                    json=json_body,
                    headers={"Authorization": f"Bearer {token}"},
                )

        if 200 <= resp.status_code < 300:
            self.repo.upsert_connection(
                PLATFORM_KEY,
                {"api_access_status": "approved", "last_error": None},
            )
            return resp.json() if resp.content else {}

        self._handle_error_response(resp)
        return {}

    def _handle_error_response(self, resp: httpx.Response) -> None:
        status = resp.status_code
        err_msg = f"Google API returned HTTP {status}"
        err_reason = ""
        try:
            data = resp.json()
            err_obj = data.get("error", {})
            err_msg = err_obj.get("message") or err_msg
            details = err_obj.get("details") or []
            if details and isinstance(details[0], dict):
                err_reason = str(details[0].get("reason") or "")
        except Exception:
            pass

        lower_msg = err_msg.lower()

        if status == 401:
            self.repo.upsert_connection(
                PLATFORM_KEY,
                {"status": "expired", "last_error": err_msg},
            )
            raise GoogleBusinessAPIError(
                "Google authorization expired or invalid. Please reconnect your Google account.",
                error_code="INVALID_CREDENTIALS",
                status_code=401,
            )

        if status == 403:
            if "quota" in lower_msg or "access" in lower_msg or "not been used" in lower_msg or "disabled" in lower_msg:
                self.repo.upsert_connection(
                    PLATFORM_KEY,
                    {"api_access_status": "pending_approval", "last_error": err_msg},
                )
                raise GoogleBusinessAPIError(
                    f"Google Business Profile API access is not approved yet or API is disabled for this Google Cloud project: {err_msg}",
                    error_code="API_ACCESS_NOT_APPROVED",
                    status_code=403,
                )
            self.repo.upsert_connection(
                PLATFORM_KEY,
                {"api_access_status": "insufficient_permissions", "last_error": err_msg},
            )
            raise GoogleBusinessAPIError(
                f"Insufficient permissions for this Google Business Profile location: {err_msg}",
                error_code="INSUFFICIENT_PERMISSIONS",
                status_code=403,
            )

        if status == 404:
            raise GoogleBusinessAPIError(
                f"Google Business Profile account or location not found: {err_msg}",
                error_code="LOCATION_NOT_FOUND",
                status_code=404,
            )

        if status == 429:
            if "quota" in lower_msg or "rate" in lower_msg or "0" in lower_msg:
                # Google returns 429 with quota=0 when GBP API access hasn't been approved
                if "quota" in lower_msg and "0" in lower_msg:
                    self.repo.upsert_connection(
                        PLATFORM_KEY,
                        {"api_access_status": "pending_approval", "last_error": err_msg},
                    )
                    raise GoogleBusinessAPIError(
                        "Google Business Profile API quota is 0 (API access approval required from Google).",
                        error_code="API_ACCESS_NOT_APPROVED",
                        status_code=429,
                    )
            raise GoogleBusinessAPIError(
                f"Google Business Profile API rate limit exceeded: {err_msg}",
                error_code="RATE_LIMITED",
                status_code=429,
            )

        raise GoogleBusinessAPIError(
            f"Google Business Profile API error ({err_reason or status}): {err_msg}",
            error_code="GOOGLE_API_ERROR",
            status_code=status,
        )

    async def list_accounts(self) -> List[Dict[str, Any]]:
        data = await self._request("GET", f"{ACCOUNTS_BASE_URL}/accounts")
        accounts = data.get("accounts") or []
        results = []
        for acc in accounts:
            name = acc.get("name", "")  # e.g. accounts/123456789
            account_id = name.split("/")[-1] if "/" in name else name
            results.append(
                {
                    "name": name,
                    "account_id": account_id,
                    "account_name": acc.get("accountName") or account_id,
                    "type": acc.get("type"),
                    "role": acc.get("role"),
                }
            )
        return results

    async def list_locations(self, account_id: str) -> List[Dict[str, Any]]:
        clean_acc = account_id.split("/")[-1] if "/" in account_id else account_id
        url = f"{LOCATIONS_BASE_URL}/accounts/{clean_acc}/locations"
        data = await self._request(
            "GET",
            url,
            params={"readMask": "name,title,storefrontAddress,websiteUri", "pageSize": 100},
        )
        locations = data.get("locations") or []
        results = []
        for loc in locations:
            name = loc.get("name", "")  # e.g. locations/987654321
            loc_id = name.split("/")[-1] if "/" in name else name
            addr = loc.get("storefrontAddress") or {}
            addr_lines = addr.get("addressLines") or []
            city = addr.get("locality") or ""
            region = addr.get("administrativeArea") or ""
            formatted_addr = ", ".join([p for p in [*addr_lines, city, region] if p])
            results.append(
                {
                    "name": name,
                    "location_id": loc_id,
                    "title": loc.get("title") or loc_id,
                    "address": formatted_addr,
                    "website_uri": loc.get("websiteUri"),
                }
            )
        return results

    def select_location(
        self,
        *,
        account_id: str,
        account_name: str,
        location_id: str,
        location_name: str,
        location_address: Optional[str] = None,
    ) -> Dict[str, Any]:
        clean_acc = account_id.split("/")[-1] if "/" in account_id else account_id
        clean_loc = location_id.split("/")[-1] if "/" in location_id else location_id
        self.repo.upsert_connection(
            PLATFORM_KEY,
            {
                "account_id": clean_acc,
                "account_name": account_name,
                "location_id": clean_loc,
                "location_name": location_name,
                "location_address": location_address,
            },
        )
        return self.oauth.get_public_status()

    async def create_local_post(
        self,
        payload: Dict[str, Any],
        *,
        account_id: Optional[str] = None,
        location_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        conn = self.repo.get_connection(PLATFORM_KEY)
        acc_id = account_id or (conn.get("account_id") if conn else None)
        loc_id = location_id or (conn.get("location_id") if conn else None)

        if not acc_id or not loc_id:
            raise GoogleBusinessAPIError(
                "No Google Business Profile location selected. Please select a business location in Auto-Posting settings.",
                error_code="LOCATION_NOT_SELECTED",
                status_code=400,
            )

        url = f"{LOCAL_POSTS_BASE_URL}/accounts/{acc_id}/locations/{loc_id}/localPosts"
        try:
            return await self._request("POST", url, json_body=payload)
        except httpx.RequestError as exc:
            raise GoogleBusinessAPIError(
                f"Network error while contacting Google Business Profile API: {exc}",
                error_code="NETWORK_ERROR",
                status_code=503,
            ) from exc
        except GoogleOAuthError as exc:
            raise GoogleBusinessAPIError(
                str(exc),
                error_code=exc.error_code,
                status_code=401,
            ) from exc


google_business_client = GoogleBusinessAPIClient()
