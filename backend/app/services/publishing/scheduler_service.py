"""
Background Scheduler for Multi-Platform Auto-Posting.
Polls due scheduled posts and dispatches them independently to LinkedIn and
Google Business Profile with atomic claiming to prevent duplicate publishing.
"""

import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional

from backend.app.services.publishing.publisher_service import (
    MultiPlatformPublisher,
    multi_platform_publisher,
)
from backend.app.services.publishing.repository import PublishingRepository, publishing_repo

logger = logging.getLogger(__name__)


class PublishingScheduler:
    """Async background loop that executes due scheduled posts."""

    def __init__(
        self,
        repo: Optional[PublishingRepository] = None,
        publisher: Optional[MultiPlatformPublisher] = None,
        poll_interval_seconds: int = 15,
    ):
        self.repo = repo or publishing_repo
        self.publisher = publisher or multi_platform_publisher
        self.poll_interval_seconds = poll_interval_seconds
        self._task: Optional[asyncio.Task] = None
        self._stop_event: Optional[asyncio.Event] = None

    async def run_due_posts_once(self, now_utc: Optional[datetime] = None) -> int:
        due_posts = self.repo.claim_due_scheduled_posts(now_utc=now_utc or datetime.now(timezone.utc))
        for post in due_posts:
            try:
                await self.publisher.publish_post(post["post_id"])
            except Exception as exc:
                logger.error("Scheduled dispatch failed for post %s: %s", post["post_id"], exc)
        return len(due_posts)

    async def _loop(self) -> None:
        assert self._stop_event is not None
        while not self._stop_event.is_set():
            try:
                await self.run_due_posts_once()
            except Exception as exc:
                logger.warning("Scheduler tick error: %s", exc)
            try:
                await asyncio.wait_for(self._stop_event.wait(), timeout=self.poll_interval_seconds)
            except asyncio.TimeoutError:
                continue

    def start(self) -> None:
        if self._task is not None and not self._task.done():
            return
        self._stop_event = asyncio.Event()
        self._task = asyncio.create_task(self._loop())
        logger.info("Multi-platform publishing scheduler started (interval=%ss).", self.poll_interval_seconds)

    async def stop(self) -> None:
        if self._stop_event:
            self._stop_event.set()
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None


publishing_scheduler = PublishingScheduler()
