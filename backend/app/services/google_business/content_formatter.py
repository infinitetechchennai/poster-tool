"""
Google Business Profile Content Formatter & Validator.

Transforms multi-platform / LinkedIn-style post content into a clean,
compliant Google Business Profile localPost payload:
https://developers.google.com/my-business/reference/rest/v4/accounts.locations.localPosts/create
"""

import os
import re
import struct
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

SUPPORTED_POST_TYPES = {"STANDARD", "OFFER", "EVENT"}
SUPPORTED_CTA_TYPES = {"LEARN_MORE", "BOOK", "ORDER", "SHOP", "SIGN_UP", "CALL"}
SUPPORTED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
MAX_SUMMARY_LENGTH = 1500
MIN_IMAGE_BYTES = 10 * 1024  # 10 KB
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MIN_IMAGE_DIMENSION = 250  # 250 x 250 px


class GoogleContentValidationError(ValueError):
    """Raised when post content or media fails Google Business Profile validation."""

    def __init__(self, message: str, error_code: str = "VALIDATION_ERROR"):
        super().__init__(message)
        self.error_code = error_code


def normalize_website_url(url: Optional[str]) -> Optional[str]:
    if not url or not str(url).strip():
        return None
    cleaned = str(url).strip()
    if not cleaned.startswith(("http://", "https://")):
        cleaned = f"https://{cleaned}"
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise GoogleContentValidationError(
            f"Invalid website URL for Google Business Profile CTA: {url}",
            error_code="INVALID_WEBSITE_URL",
        )
    return cleaned


def _inspect_image_dimensions(file_path: str) -> Optional[Tuple[int, int]]:
    """Reads PNG or JPEG dimensions from file header without external dependencies."""
    try:
        with open(file_path, "rb") as f:
            head = f.read(32)
            # PNG
            if head[:8] == b"\x89PNG\r\n\x1a\n" and len(head) >= 24:
                w, h = struct.unpack(">II", head[16:24])
                return w, h
            # JPEG
            if head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    marker_bytes = f.read(2)
                    if len(marker_bytes) < 2:
                        break
                    while marker_bytes[0] != 0xFF:
                        marker_bytes = marker_bytes[1:] + f.read(1)
                        if len(marker_bytes) < 2:
                            return None
                    marker = marker_bytes[1]
                    if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                        continue
                    size_bytes = f.read(2)
                    if len(size_bytes) < 2:
                        break
                    seg_len = struct.unpack(">H", size_bytes)[0]
                    if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                        data = f.read(5)
                        if len(data) == 5:
                            _, h, w = struct.unpack(">BHH", data)
                            return w, h
                        break
                    f.seek(seg_len - 2, os.SEEK_CUR)
    except OSError:
        return None
    return None


def validate_google_image_url(
    image_url: Optional[str],
    local_file_path: Optional[str] = None,
) -> Optional[str]:
    """
    Validates that an image URL meets Google Business Profile API requirements:
    - Must be a publicly accessible HTTPS URL (not localhost, 127.0.0.1, or data: URI)
    - Must be JPG or PNG
    - If local_file_path is provided, validates 10KB-5MB size and >=250x250 dimensions.
    """
    if not image_url or not str(image_url).strip():
        return None

    url = str(image_url).strip()
    if url.startswith("data:"):
        raise GoogleContentValidationError(
            "Google Business Profile requires a publicly accessible HTTPS image URL, not a base64 data URI.",
            error_code="INVALID_IMAGE_URL",
        )

    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise GoogleContentValidationError(
            "Google Business Profile requires a publicly accessible HTTPS image URL (configure PUBLIC_BASE_URL for local assets).",
            error_code="INVALID_IMAGE_URL",
        )

    host = (parsed.hostname or "").lower()
    if host in ("localhost", "127.0.0.1", "0.0.0.0") or host.endswith(".local"):
        raise GoogleContentValidationError(
            f"Image URL host '{host}' is not publicly reachable by Google servers. Set PUBLIC_BASE_URL to an HTTPS public domain.",
            error_code="INVALID_IMAGE_URL",
        )

    ext = os.path.splitext(parsed.path)[1].lower()
    if ext and ext not in SUPPORTED_IMAGE_EXTENSIONS:
        raise GoogleContentValidationError(
            f"Unsupported image format '{ext}' for Google Business Profile. Use JPG or PNG.",
            error_code="UNSUPPORTED_IMAGE_FORMAT",
        )

    if local_file_path and os.path.exists(local_file_path):
        size_bytes = os.path.getsize(local_file_path)
        if size_bytes < MIN_IMAGE_BYTES or size_bytes > MAX_IMAGE_BYTES:
            raise GoogleContentValidationError(
                f"Image file size ({size_bytes} bytes) must be between 10 KB and 5 MB for Google Business Profile.",
                error_code="INVALID_IMAGE_SIZE",
            )
        dims = _inspect_image_dimensions(local_file_path)
        if dims and (dims[0] < MIN_IMAGE_DIMENSION or dims[1] < MIN_IMAGE_DIMENSION):
            raise GoogleContentValidationError(
                f"Image dimensions ({dims[0]}x{dims[1]}) are below Google Business Profile minimum of 250x250 px.",
                error_code="INVALID_IMAGE_DIMENSIONS",
            )

    return url


def clean_text_for_google(raw_text: str) -> str:
    """
    Strips LinkedIn-specific markdown/formatting and trims excessive hashtags
    while preserving the core marketing message.
    """
    if not raw_text:
        return ""
    text = raw_text.replace("\r\n", "\n")
    # Strip markdown bold/italic/headings/links
    text = re.sub(r"\*\*(.*?)\*\*", r"\1", text)
    text = re.sub(r"__(.*?)__", r"\1", text)
    text = re.sub(r"^#{1,6}\s+", "", text, flags=re.MULTILINE)
    text = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1 (\2)", text)
    # Remove LinkedIn signature boilerplate if present
    text = re.sub(r"\n*—\s*\n*Follow\s+.*?for more insights\.?\s*$", "", text, flags=re.IGNORECASE | re.DOTALL)
    # Limit inline hashtags to at most 3 clean tags so Google Posts don't look spammy
    hashtags: List[str] = re.findall(r"(?<!\w)#[A-Za-z0-9_]+", text)
    if len(hashtags) > 3:
        keep = set(hashtags[:3])
        for tag in hashtags[3:]:
            text = re.sub(rf"(?<!\w){re.escape(tag)}\b", "", text, count=1)
        # Keep order clean
        _ = keep
    # Collapse excessive blank lines/spaces
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()

    if len(text) > MAX_SUMMARY_LENGTH:
        text = text[: MAX_SUMMARY_LENGTH - 3].rstrip() + "..."
    return text


def format_google_local_post(
    *,
    content: str,
    title: Optional[str] = None,
    post_type: str = "STANDARD",
    cta_type: Optional[str] = "LEARN_MORE",
    website_url: Optional[str] = None,
    image_url: Optional[str] = None,
    local_image_path: Optional[str] = None,
    offer_details: Optional[Dict[str, Any]] = None,
    event_details: Optional[Dict[str, Any]] = None,
    language_code: str = "en-US",
) -> Dict[str, Any]:
    """
    Builds and validates an official Google Business Profile localPosts.create request body.
    """
    normalized_type = (post_type or "STANDARD").upper()
    if normalized_type not in SUPPORTED_POST_TYPES:
        raise GoogleContentValidationError(
            f"Unsupported Google Business Profile post type '{post_type}'. Use STANDARD, OFFER, or EVENT.",
            error_code="UNSUPPORTED_POST_TYPE",
        )

    raw_combined = content.strip() if content else ""
    if title and title.strip() and title.strip().lower() not in raw_combined.lower():
        raw_combined = f"{title.strip()}\n\n{raw_combined}" if raw_combined else title.strip()

    summary = clean_text_for_google(raw_combined)
    if not summary:
        raise GoogleContentValidationError(
            "Post summary cannot be empty for Google Business Profile.",
            error_code="EMPTY_CONTENT",
        )

    payload: Dict[str, Any] = {
        "languageCode": language_code,
        "summary": summary,
        "topicType": normalized_type,
    }

    # CTA button & URL
    clean_url = normalize_website_url(website_url)
    if cta_type and cta_type.upper() in SUPPORTED_CTA_TYPES:
        act = cta_type.upper()
        if act == "CALL":
            payload["callToAction"] = {"actionType": "CALL"}
        elif clean_url:
            payload["callToAction"] = {"actionType": act, "url": clean_url}

    # Media (official Google format: mediaFormat PHOTO + public HTTPS sourceUrl)
    validated_img = validate_google_image_url(image_url, local_file_path=local_image_path)
    if validated_img:
        payload["media"] = [
            {
                "mediaFormat": "PHOTO",
                "sourceUrl": validated_img,
            }
        ]

    # Event / Offer metadata
    if normalized_type == "EVENT":
        ev = event_details or {}
        ev_title = (ev.get("title") or title or summary[:58]).strip()
        payload["event"] = {
            "title": ev_title[:58],
            "schedule": ev.get("schedule") or {},
        }
    elif normalized_type == "OFFER":
        of = offer_details or {}
        offer_obj: Dict[str, Any] = {}
        if of.get("couponCode"):
            offer_obj["couponCode"] = str(of["couponCode"])
        if of.get("redeemOnlineUrl"):
            offer_obj["redeemOnlineUrl"] = normalize_website_url(of["redeemOnlineUrl"])
        if of.get("termsConditions"):
            offer_obj["termsConditions"] = str(of["termsConditions"])
        if offer_obj:
            payload["offer"] = offer_obj

    return payload
