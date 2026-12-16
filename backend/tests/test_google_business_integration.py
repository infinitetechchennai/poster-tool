"""
Comprehensive Verification Suite for Google Business Profile + LinkedIn Auto-Posting.
Covers all 10 required test scenarios without modifying or breaking existing LinkedIn logic.
"""

import asyncio
import os
import tempfile
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.google_business.api_client import (
    GoogleBusinessAPIClient,
    GoogleBusinessAPIError,
)
from backend.app.services.google_business.content_formatter import (
    GoogleContentValidationError,
    format_google_local_post,
)
from backend.app.services.google_business.oauth_service import GoogleOAuthService
from backend.app.services.publishing.publisher_service import (
    GOOGLE_PLATFORM,
    LINKEDIN_PLATFORM,
    MultiPlatformPublisher,
)
from backend.app.services.publishing.repository import PublishingRepository
from backend.app.services.publishing.scheduler_service import PublishingScheduler


@pytest.fixture
def isolated_repo(tmp_path):
    db_file = os.path.join(str(tmp_path), "test_publishing.db")
    return PublishingRepository(sqlite_path=db_file, force_sqlite=True)


def _seed_connected_google(repo: PublishingRepository):
    repo.upsert_connection(
        GOOGLE_PLATFORM,
        {
            "status": "connected",
            "api_access_status": "approved",
            "access_token": "secret-access-token-do-not-leak",
            "refresh_token": "secret-refresh-token-do-not-leak",
            "token_expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            "google_email": "admin@infinitetechai.com",
            "account_id": "123456789",
            "account_name": "InfiniteTech AI",
            "location_id": "987654321",
            "location_name": "InfiniteTech AI HQ",
        },
    )


def test_1_linkedin_only_publishing_works(isolated_repo):
    """Test 1: Existing LinkedIn-only publishing still works."""
    li_calls = []

    async def li_handler(post):
        li_calls.append(post["post_id"])
        return {"external_post_id": "li_101"}

    publisher = MultiPlatformPublisher(repo=isolated_repo, linkedin_publisher=li_handler)
    post = isolated_repo.create_post(
        {
            "title": "AI Automation",
            "content": "Custom AI Chatbot Development for Modern Businesses.",
            "platforms": [LINKEDIN_PLATFORM],
        }
    )

    result = asyncio.run(publisher.publish_post(post["post_id"]))
    assert result["overall_status"] == "published"
    assert result["platform_statuses"][LINKEDIN_PLATFORM]["status"] == "published"
    assert len(li_calls) == 1


def test_2_google_only_publishing_when_approved(isolated_repo):
    """Test 2: Google-only publishing works when API access is approved."""
    _seed_connected_google(isolated_repo)
    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        return_value={
            "name": "accounts/123456789/locations/987654321/localPosts/gp_555",
            "searchUrl": "https://search.google.com/local/posts?q=gp_555",
        }
    )

    mock_linkedin = AsyncMock(
        return_value={"external_post_id": "li_mock_1", "external_post_url": "https://www.linkedin.com/feed/update/li_mock_1"}
    )
    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=mock_linkedin,
    )
    post = isolated_repo.create_post(
        {
            "title": "Custom AI Chatbots",
            "content": "**Custom AI Chatbot Development** for Modern Businesses. #AI #Automation #Enterprise #Chatbots #Tech",
            "image_url": "https://cdn.infinitetechai.com/ai-chatbot.jpg",
            "website_url": "https://infinitetechai.com/",
            "post_type": "STANDARD",
            "cta_type": "LEARN_MORE",
            "platforms": [GOOGLE_PLATFORM],
        }
    )

    result = asyncio.run(publisher.publish_post(post["post_id"]))
    assert result["overall_status"] == "published"
    gp = result["platform_statuses"][GOOGLE_PLATFORM]
    assert gp["status"] == "published"
    assert gp["external_post_id"].endswith("gp_555")
    sent_payload = mock_google_client.create_local_post.call_args[0][0]
    assert sent_payload["topicType"] == "STANDARD"
    assert sent_payload["callToAction"] == {"actionType": "LEARN_MORE", "url": "https://infinitetechai.com/"}
    assert sent_payload["media"] == [{"mediaFormat": "PHOTO", "sourceUrl": "https://cdn.infinitetechai.com/ai-chatbot.jpg"}]
    assert "**" not in sent_payload["summary"]


def test_3_simultaneous_linkedin_and_google_publishing(isolated_repo):
    """Test 3: Simultaneous LinkedIn + Google publishing works."""
    _seed_connected_google(isolated_repo)
    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        return_value={"name": "accounts/123/locations/987/localPosts/gp_1", "searchUrl": "https://google.com/post/1"}
    )

    mock_linkedin = AsyncMock(
        return_value={"external_post_id": "li_mock_1", "external_post_url": "https://www.linkedin.com/feed/update/li_mock_1"}
    )
    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=mock_linkedin,
    )
    post = isolated_repo.create_post(
        {
            "title": "InfiniteTech AI",
            "content": "Custom AI Chatbot Development for Modern Businesses.",
            "image_url": "https://cdn.infinitetechai.com/ai-chatbot.jpg",
            "website_url": "https://infinitetechai.com/",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
        }
    )

    result = asyncio.run(publisher.publish_post(post["post_id"]))
    assert result["overall_status"] == "published"
    assert result["platform_statuses"][LINKEDIN_PLATFORM]["status"] == "published"
    assert result["platform_statuses"][GOOGLE_PLATFORM]["status"] == "published"


def test_4_linkedin_success_google_failure_handled_independently(isolated_repo):
    """Test 4: LinkedIn success + Google failure marks post partially_published."""
    _seed_connected_google(isolated_repo)
    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        side_effect=GoogleBusinessAPIError(
            "Google Business Profile API access is not approved yet.",
            error_code="API_ACCESS_NOT_APPROVED",
            status_code=403,
        )
    )

    mock_linkedin = AsyncMock(
        return_value={"external_post_id": "li_mock_1", "external_post_url": "https://www.linkedin.com/feed/update/li_mock_1"}
    )
    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=mock_linkedin,
    )
    post = isolated_repo.create_post(
        {
            "title": "AI Services",
            "content": "Enterprise AI Systems.",
            "image_url": "https://cdn.infinitetechai.com/ai.png",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
        }
    )

    result = asyncio.run(publisher.publish_post(post["post_id"]))
    assert result["overall_status"] == "partially_published"
    assert result["platform_statuses"][LINKEDIN_PLATFORM]["status"] == "published"
    assert result["platform_statuses"][GOOGLE_PLATFORM]["status"] == "failed"
    assert result["platform_statuses"][GOOGLE_PLATFORM]["error_code"] == "API_ACCESS_NOT_APPROVED"


def test_5_google_success_linkedin_failure_handled_independently(isolated_repo):
    """Test 5: Google success + LinkedIn failure marks post partially_published."""
    _seed_connected_google(isolated_repo)
    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        return_value={"name": "accounts/123/locations/987/localPosts/gp_2"}
    )

    async def failing_linkedin(_post):
        raise RuntimeError("LinkedIn session unavailable")

    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=failing_linkedin,
    )
    post = isolated_repo.create_post(
        {
            "title": "AI Services",
            "content": "Enterprise AI Systems.",
            "image_url": "https://cdn.infinitetechai.com/ai.png",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
        }
    )

    result = asyncio.run(publisher.publish_post(post["post_id"]))
    assert result["overall_status"] == "partially_published"
    assert result["platform_statuses"][GOOGLE_PLATFORM]["status"] == "published"
    assert result["platform_statuses"][LINKEDIN_PLATFORM]["status"] == "failed"


def test_6_scheduled_publishing_both_platforms_and_no_duplicates(isolated_repo):
    """Test 6: Scheduled publishing works for both platforms and prevents duplicate runs."""
    _seed_connected_google(isolated_repo)
    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        return_value={"name": "accounts/123/locations/987/localPosts/gp_sched"}
    )

    mock_linkedin = AsyncMock(
        return_value={"external_post_id": "li_mock_1", "external_post_url": "https://www.linkedin.com/feed/update/li_mock_1"}
    )
    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=mock_linkedin,
    )
    scheduler = PublishingScheduler(repo=isolated_repo, publisher=publisher)

    past_time = (datetime.now(timezone.utc) - timedelta(minutes=2)).isoformat()
    post = isolated_repo.create_post(
        {
            "title": "Scheduled Launch",
            "content": "Scheduled launch announcement.",
            "image_url": "https://cdn.infinitetechai.com/launch.jpg",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
            "scheduled_at": past_time,
            "timezone": "Asia/Kolkata",
        }
    )
    assert post["overall_status"] == "scheduled"

    dispatched_first = asyncio.run(scheduler.run_due_posts_once())
    dispatched_second = asyncio.run(scheduler.run_due_posts_once())
    assert dispatched_first == 1
    assert dispatched_second == 0  # Atomic claim prevents duplicate publishing!

    updated = isolated_repo.get_post(post["post_id"])
    assert updated["overall_status"] == "published"
    assert updated["platform_statuses"][LINKEDIN_PLATFORM]["status"] == "published"
    assert updated["platform_statuses"][GOOGLE_PLATFORM]["status"] == "published"


def test_7_retry_google_does_not_duplicate_linkedin(isolated_repo):
    """Test 7: Retrying Google does not republish already-published LinkedIn."""
    _seed_connected_google(isolated_repo)
    li_count = 0

    async def li_handler(post):
        nonlocal li_count
        li_count += 1
        return {"external_post_id": f"li_{li_count}"}

    mock_google_client = MagicMock(spec=GoogleBusinessAPIClient)
    mock_google_client.create_local_post = AsyncMock(
        side_effect=[
            GoogleBusinessAPIError("Temporary network timeout", error_code="NETWORK_ERROR", status_code=503),
            {"name": "accounts/123/locations/987/localPosts/gp_retry_ok"},
        ]
    )

    publisher = MultiPlatformPublisher(
        repo=isolated_repo,
        google_client=mock_google_client,
        linkedin_publisher=li_handler,
    )
    post = isolated_repo.create_post(
        {
            "title": "Retry Test",
            "content": "Testing single-platform retry.",
            "image_url": "https://cdn.infinitetechai.com/retry.jpg",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
        }
    )

    first = asyncio.run(publisher.publish_post(post["post_id"]))
    assert first["overall_status"] == "partially_published"
    assert li_count == 1

    # Retry ONLY Google
    retried = asyncio.run(publisher.publish_post(post["post_id"], only_platform=GOOGLE_PLATFORM, is_retry=True))
    assert retried["overall_status"] == "published"
    assert li_count == 1  # LinkedIn was NOT republished!
    assert retried["platform_statuses"][GOOGLE_PLATFORM]["retry_count"] == 1


def test_8_existing_image_upload_and_google_image_validation():
    """Test 8: Existing image upload endpoint works and Google image validation rejects non-HTTPS."""
    client = TestClient(app)
    resp = client.post(
        "/api/upload-image",
        files={"file": ("test_upload.png", b"\x89PNG\r\n\x1a\n" + b"\x00" * 100, "image/png")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "uploaded_success"
    assert body["image_url"].startswith("/assets/generated-images/upload_")
    # Cleanup uploaded test file
    if os.path.exists(body["local_image_path"]):
        os.remove(body["local_image_path"])

    # Google validator rejects localhost or data URI
    with pytest.raises(GoogleContentValidationError):
        format_google_local_post(
            content="Hello Google",
            image_url="http://localhost:8000/assets/test.jpg",
        )


def test_9_existing_and_multiplatform_post_history_routes(isolated_repo):
    """Test 9: Multi-platform post history endpoint returns independent statuses."""
    _seed_connected_google(isolated_repo)
    isolated_repo.create_post(
        {
            "title": "History Entry",
            "content": "Saved history post.",
            "platforms": [LINKEDIN_PLATFORM, GOOGLE_PLATFORM],
        }
    )
    with patch("backend.app.routers.publishing.publishing_repo", isolated_repo):
        client = TestClient(app)
        resp = client.get("/api/publishing/posts")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 1
        assert data["posts"][0]["title"] == "History Entry"
        assert LINKEDIN_PLATFORM in data["posts"][0]["platform_statuses"]
        assert GOOGLE_PLATFORM in data["posts"][0]["platform_statuses"]


def test_10_existing_app_and_oauth_security_unaffected(isolated_repo):
    """Test 10: Existing endpoints work and /api/google/status never leaks tokens."""
    _seed_connected_google(isolated_repo)
    oauth = GoogleOAuthService(repo=isolated_repo)
    with patch("backend.app.routers.google_business.google_oauth_service", oauth):
        client = TestClient(app)
        status_resp = client.get("/api/google/status")
        assert status_resp.status_code == 200
        s_json = status_resp.json()
        assert s_json["connected"] is True
        assert "access_token" not in s_json
        assert "refresh_token" not in s_json
        assert "secret-access-token" not in str(s_json)

        # Existing app endpoints remain intact
        assert client.get("/api/templates").status_code == 200
        assert client.get("/api/presets").status_code == 200
