import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from backend.app.db.session import SessionLocal, engine, get_db
from backend.app.main import app


@pytest.fixture()
def db_client():
    """
    Runs each test inside an outer PostgreSQL transaction that rolls back on teardown,
    exercising real ai_img constraints while leaving zero test rows behind.
    """
    connection = engine.connect()
    transaction = connection.begin()
    session = SessionLocal(bind=connection, join_transaction_mode="create_savepoint")

    def override_get_db():
        try:
            yield session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, session
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        transaction.rollback()
        connection.close()


def test_content_creation_versioning_restore_and_review_history(db_client):
    client, _ = db_client

    # 1. Create custom Single Topic content (no legacy keyword_id or intent_id required)
    create_res = client.post(
        "/api/v2/contents",
        json={
            "source_mode": "single",
            "topic": "Custom Cloud FinOps Advisory",
            "category": "services",
            "template_id": "services-fixed-1080",
            "platform": "LinkedIn",
            "format_id": "linkedin-landscape",
            "initial_version": {
                "origin": "ai_generated",
                "model_used": "llama-3.3-70b-versatile",
                "headline": "Cloud FinOps Advisory",
                "description": "Reduce cloud spend with automated governance.",
                "bullet_points": ["Cost visibility", "Rightsizing", "Reserved planning"],
                "cta": "Book FinOps Review",
                "hashtags": ["#FinOps", "#Cloud"],
            },
        },
    )
    assert create_res.status_code == 201, create_res.text
    created = create_res.json()
    content_id = created["content_id"]
    assert created["review_status"] == "draft"
    assert created["current_version_number"] == 1
    assert len(created["versions"]) == 1
    v1_id = created["versions"][0]["version_id"]

    # 2. Append user edit -> creates immutable v2 without overwriting v1
    v2_res = client.post(
        f"/api/v2/contents/{content_id}/versions",
        json={
            "origin": "user_edited",
            "headline": "Enterprise Cloud FinOps & Cost Governance",
            "description": "Cut wasted cloud spend across AWS and Azure.",
            "bullet_points": ["Real-time spend alerts", "Automated rightsizing", "Tag compliance"],
            "cta": "Schedule Audit",
            "change_summary": "Sharpened headline and bullets",
            "created_by": "pradeep",
        },
    )
    assert v2_res.status_code == 201, v2_res.text
    v2 = v2_res.json()
    assert v2["version_number"] == 2
    assert v2["origin"] == "user_edited"

    # 3. Restore v1 -> creates v3 with origin='restored' and restored_from_version_id=v1_id
    v3_res = client.post(f"/api/v2/contents/{content_id}/restore/1?created_by=pradeep")
    assert v3_res.status_code == 201, v3_res.text
    v3 = v3_res.json()
    assert v3["version_number"] == 3
    assert v3["origin"] == "restored"
    assert v3["restored_from_version_id"] == v1_id
    assert v3["headline"] == "Cloud FinOps Advisory"

    # 4. Full review transition history tied to specific versions
    r1 = client.post(
        f"/api/v2/contents/{content_id}/reviews",
        json={"version_id": v2["version_id"], "to_status": "pending_review", "reviewer_name": "pradeep"},
    )
    assert r1.status_code == 201
    r2 = client.post(
        f"/api/v2/contents/{content_id}/reviews",
        json={"version_id": v2["version_id"], "to_status": "rejected", "reviewer_name": "lead", "feedback": "Use v1 headline"},
    )
    assert r2.status_code == 201
    r3 = client.post(
        f"/api/v2/contents/{content_id}/reviews",
        json={"version_id": v3["version_id"], "to_status": "approved", "reviewer_name": "lead", "feedback": "Approved restored v3"},
    )
    assert r3.status_code == 201

    detail = client.get(f"/api/v2/contents/{content_id}").json()
    assert detail["review_status"] == "approved"
    assert detail["current_version_number"] == 3
    assert [v["version_number"] for v in detail["versions"]] == [1, 2, 3]
    assert [(rv["from_status"], rv["to_status"], rv["version_id"]) for rv in detail["reviews"]] == [
        ("draft", "pending_review", v2["version_id"]),
        ("pending_review", "rejected", v2["version_id"]),
        ("rejected", "approved", v3["version_id"]),
    ]


def test_bulk_batch_posters_metadata_and_archive(db_client):
    client, session = db_client

    # 1. Create and update a BulkGenerationBatch
    b_res = client.post(
        "/api/v2/batches",
        json={"source_filename": "PostCraft_10_Demo.xlsx", "sheet_name": "Master Intent", "total_rows": 10},
    )
    assert b_res.status_code == 201
    batch_id = b_res.json()["batch_id"]

    upd_res = client.patch(
        f"/api/v2/batches/{batch_id}",
        json={"completed_rows": 10, "failed_rows": 0, "status": "completed"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["status"] == "completed"
    assert upd_res.json()["completed_at"] is not None

    # 2. Create GeneratedContent linked to batch
    c_res = client.post(
        "/api/v2/contents",
        json={
            "source_mode": "excel_bulk",
            "batch_id": batch_id,
            "keyword_id": "KW001",
            "topic": "Pongal Harvest Greetings",
            "category": "festival",
            "template_id": "festival-universal-1080",
            "platform": "Instagram",
            "format_id": "instagram-square",
            "initial_version": {
                "headline": "Warm Wishes for a Joyful Pongal",
                "bullet_points": ["Celebrate harvest joy", "Share sweet Pongal", "Prosperity ahead"],
            },
        },
    )
    assert c_res.status_code == 201
    content_id = c_res.json()["content_id"]
    version_id = c_res.json()["versions"][0]["version_id"]

    # 3. Save poster metadata linked to content_id + version_id (poster_content_id=NULL)
    p_res = client.post(
        "/api/v2/posters",
        json={
            "content_id": content_id,
            "version_id": version_id,
            "render_engine": "canvas_web",
            "output_format": "png",
            "output_path": "posters/2026/12/pongal_kw001.png",
            "dimensions_width": 1080,
            "dimensions_height": 1080,
        },
    )
    assert p_res.status_code == 201, p_res.text
    p_data = p_res.json()
    assert p_data["poster_content_id"] is None
    assert p_data["content_id"] == content_id
    assert p_data["version_id"] == version_id

    listed = client.get(f"/api/v2/posters?content_id={content_id}").json()
    assert len(listed) == 1
    assert listed[0]["output_path"] == "posters/2026/12/pongal_kw001.png"

    # 4. Soft archive hides from default list but preserves record
    arch = client.post(f"/api/v2/contents/{content_id}/archive?archived=true")
    assert arch.status_code == 200
    assert arch.json()["is_archived"] is True

    active_list = client.get(f"/api/v2/contents?batch_id={batch_id}").json()
    assert len(active_list) == 0
    all_list = client.get(f"/api/v2/contents?batch_id={batch_id}&include_archived=true").json()
    assert len(all_list) == 1

    # 5. Verify ON DELETE RESTRICT protects generated_contents referenced by posters
    with pytest.raises(Exception):
        session.execute(text("DELETE FROM generated_contents WHERE content_id = :cid"), {"cid": content_id})
        session.flush()


def test_poster_v2_data_url_save_and_idempotency(db_client):
    from pathlib import Path
    from backend.app.config.settings import settings

    client, _session = db_client

    # 1x1 transparent PNG
    tiny_png_data_url = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    )

    c_res = client.post(
        "/api/v2/contents",
        json={
            "source_mode": "single",
            "topic": "Idempotent Poster Save Test",
            "category": "services",
            "template_id": "services-fixed-1080",
            "platform": "Instagram",
            "format_id": "instagram-square",
            "initial_version": {
                "headline": "Cloud Migration Services",
                "bullet_points": ["Zero downtime", "Automated pipelines", "Cost control"],
            },
        },
    )
    assert c_res.status_code == 201, c_res.text
    content_id = c_res.json()["content_id"]
    version_id = c_res.json()["versions"][0]["version_id"]

    created_files = []
    try:
        # First save with data_url (no output_path)
        p1 = client.post(
            "/api/v2/posters",
            json={
                "content_id": content_id,
                "version_id": version_id,
                "render_engine": "canvas_web",
                "output_format": "png",
                "data_url": tiny_png_data_url,
                "dimensions_width": 1080,
                "dimensions_height": 1080,
            },
        )
        assert p1.status_code == 201, p1.text
        p1_data = p1.json()
        assert p1_data["output_path"].startswith("/output_posters/canvas_export_")
        assert p1_data["output_path"].endswith(".png")
        saved_file = Path(settings.OUTPUT_DIR) / Path(p1_data["output_path"]).name
        assert saved_file.exists()
        created_files.append(saved_file)

        # Repeated save for same (content_id, version_id, dimensions) must be idempotent
        p2 = client.post(
            "/api/v2/posters",
            json={
                "content_id": content_id,
                "version_id": version_id,
                "render_engine": "canvas_web",
                "output_format": "png",
                "data_url": tiny_png_data_url,
                "dimensions_width": 1080,
                "dimensions_height": 1080,
            },
        )
        assert p2.status_code == 201, p2.text
        assert p2.json()["poster_id"] == p1_data["poster_id"]

        listed = client.get(f"/api/v2/posters?content_id={content_id}").json()
        assert len(listed) == 1

        # Different dimensions should create a distinct poster record
        p3 = client.post(
            "/api/v2/posters",
            json={
                "content_id": content_id,
                "version_id": version_id,
                "render_engine": "canvas_web",
                "output_format": "png",
                "data_url": tiny_png_data_url,
                "dimensions_width": 1080,
                "dimensions_height": 1350,
            },
        )
        assert p3.status_code == 201, p3.text
        assert p3.json()["poster_id"] != p1_data["poster_id"]
        created_files.append(Path(settings.OUTPUT_DIR) / Path(p3.json()["output_path"]).name)

        listed_after = client.get(f"/api/v2/posters?content_id={content_id}").json()
        assert len(listed_after) == 2
    finally:
        for f in created_files:
            if f.exists():
                f.unlink()


def test_bulk_batch_start_active_and_publishing_status_guard(db_client, monkeypatch):
    from backend.app.models.content_v2 import BulkBatchItem
    from backend.app.routers import content_v2 as content_v2_router

    client, session = db_client
    monkeypatch.setattr(content_v2_router, "start_batch_worker", lambda _bid: None)

    start_res = client.post(
        "/api/v2/batches/start",
        json={
            "source_filename": "demo.xlsx",
            "brand_context": {"companyName": "InfiniteTech AI"},
            "items": [
                {
                    "row_number": 1,
                    "keyword_id": "KW-PHASE8-1",
                    "original_keyword": "AI Services Chennai",
                    "category": "services",
                    "template_id": "services-fixed-1080",
                    "platform": "LinkedIn",
                    "format_id": "linkedin-portrait",
                    "dimensions_width": 1080,
                    "dimensions_height": 1350,
                }
            ],
        },
    )
    assert start_res.status_code == 201, start_res.text
    batch_data = start_res.json()
    batch_id = batch_data["batch_id"]
    item_id = batch_data["items"][0]["item_id"]
    assert batch_data["is_active"] is True
    assert len(batch_data["items"]) == 1

    active_res = client.get("/api/v2/batches/active")
    assert active_res.status_code == 200, active_res.text
    assert active_res.json()["batch_id"] == batch_id

    status_res = client.get("/api/publishing/platforms/status")
    assert status_res.status_code == 200, status_res.text
    platforms = status_res.json()["platforms"]
    assert {"google_business_profile", "linkedin", "instagram", "facebook", "twitter"}.issubset(platforms.keys())

    # Link content + poster to the batch item so publishing can run
    c_res = client.post(
        "/api/v2/contents",
        json={
            "source_mode": "excel_bulk",
            "batch_id": batch_id,
            "keyword_id": "KW-PHASE8-1",
            "topic": "AI Services Chennai",
            "category": "services",
            "template_id": "services-fixed-1080",
            "platform": "LinkedIn",
            "format_id": "linkedin-portrait",
            "initial_version": {
                "headline": "AI Services in Chennai",
                "caption": "Transform your workflow with AI.",
                "hashtags": ["#AI", "#Chennai"],
            },
        },
    )
    assert c_res.status_code == 201, c_res.text
    cid = c_res.json()["content_id"]
    vid = c_res.json()["versions"][0]["version_id"]

    from uuid import UUID
    db_item = session.get(BulkBatchItem, UUID(item_id))
    db_item.content_id = UUID(cid)
    db_item.status = "generated"
    session.flush()

    p_res = client.post(
        "/api/v2/posters",
        json={
            "content_id": cid,
            "version_id": vid,
            "render_engine": "canvas_web",
            "output_format": "png",
            "output_path": "/output_posters/test_phase8.png",
            "dimensions_width": 1080,
            "dimensions_height": 1350,
        },
    )
    assert p_res.status_code == 201, p_res.text

    # Publishing to an unconnected platform must fail honestly, never simulate success
    pub_res = client.post(
        f"/api/publishing/batch-items/{item_id}/publish",
        json={"platform": "LinkedIn"},
    )
    assert pub_res.status_code == 200, pub_res.text
    assert pub_res.json()["publishing_status"] == "failed"
    assert pub_res.json()["error_message"]

    # Duplicate publish prevention when already published -> HTTP 409
    db_item = session.get(BulkBatchItem, UUID(item_id))
    db_item.publishing_status = "published"
    db_item.external_post_id = "ext_123"
    session.flush()

    dup_res = client.post(
        f"/api/publishing/batch-items/{item_id}/publish",
        json={"platform": "LinkedIn"},
    )
    assert dup_res.status_code == 409


def test_bulk_batch_stop_and_resume_lifecycle(db_client, monkeypatch):
    from uuid import UUID
    from backend.app.models.content_v2 import BulkBatchItem
    from backend.app.routers import content_v2 as content_v2_router

    client, session = db_client
    worker_calls = []
    monkeypatch.setattr(content_v2_router, "start_batch_worker", lambda bid: worker_calls.append(str(bid)))

    start_res = client.post(
        "/api/v2/batches/start",
        json={
            "source_filename": "stop_resume_demo.xlsx",
            "brand_context": {"companyName": "InfiniteTech AI"},
            "items": [
                {
                    "row_number": 1,
                    "keyword_id": "KW-SR-1",
                    "original_keyword": "AI Consulting",
                    "category": "services",
                    "template_id": "services-fixed-1080",
                    "platform": "LinkedIn",
                    "format_id": "linkedin-landscape",
                    "dimensions_width": 1200,
                    "dimensions_height": 627,
                },
                {
                    "row_number": 2,
                    "keyword_id": "KW-SR-2",
                    "original_keyword": "Cloud Automation",
                    "category": "services",
                    "template_id": "signature-orange-1080",
                    "platform": "X (Twitter)",
                    "format_id": "x-landscape",
                    "dimensions_width": 1200,
                    "dimensions_height": 675,
                },
            ],
        },
    )
    assert start_res.status_code == 201, start_res.text
    batch_id = start_res.json()["batch_id"]
    item1_id = start_res.json()["items"][0]["item_id"]

    # Mark first item completed
    it1 = session.get(BulkBatchItem, UUID(item1_id))
    it1.status = "completed"
    session.flush()

    # Stop batch (must be idempotent and keep is_active=True so refresh restores it)
    stop1 = client.post(f"/api/v2/batches/{batch_id}/stop")
    assert stop1.status_code == 200, stop1.text
    assert stop1.json()["status"] == "stopped"
    assert stop1.json()["is_active"] is True

    stop2 = client.post(f"/api/v2/batches/{batch_id}/stop")
    assert stop2.status_code == 200
    assert stop2.json()["status"] == "stopped"

    # Active endpoint must still return stopped batch on refresh without auto-starting worker
    calls_before = len(worker_calls)
    active_after_stop = client.get("/api/v2/batches/active")
    assert active_after_stop.status_code == 200
    assert active_after_stop.json()["status"] == "stopped"
    assert len(worker_calls) == calls_before

    # Resume batch -> transitions back to running and schedules worker for remaining pending item only
    res_resume = client.post(f"/api/v2/batches/{batch_id}/resume")
    assert res_resume.status_code == 200, res_resume.text
    assert res_resume.json()["status"] == "running"
    assert res_resume.json()["items"][0]["status"] == "completed"
    assert res_resume.json()["items"][1]["status"] == "pending"
    assert len(worker_calls) == calls_before + 1


def test_source_mode_filtering_for_text_topics_vs_excel_bulk(db_client):
    client, _session = db_client
    tiny_png = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    )

    from pathlib import Path
    from backend.app.config.settings import settings

    created_files = []
    try:
        c_text = client.post(
            "/api/v2/contents",
            json={
                "source_mode": "text_topics",
                "topic": "Cloud Computing Cost Optimization Strategies",
                "category": "services",
                "template_id": "services-fixed-1080",
                "platform": "Instagram",
                "format_id": "instagram-square",
                "initial_version": {
                    "headline": "Optimize Cloud Costs With FinOps",
                    "description": "Reduce waste across multi-cloud workloads.",
                    "bullet_points": ["Right-sizing", "Automated schedules"],
                    "cta": "Learn More",
                    "linkedin_caption": "Cloud FinOps strategies.",
                    "hashtags": ["#FinOps", "#Cloud"],
                },
            },
        )
        assert c_text.status_code == 201, c_text.text
        p_text = client.post(
            "/api/v2/posters",
            json={
                "content_id": c_text.json()["content_id"],
                "version_id": c_text.json()["versions"][0]["version_id"],
                "render_engine": "canvas_web",
                "output_format": "png",
                "data_url": tiny_png,
                "dimensions_width": 1080,
                "dimensions_height": 1080,
            },
        )
        assert p_text.status_code == 201, p_text.text
        created_files.append(Path(settings.OUTPUT_DIR) / Path(p_text.json()["output_path"]).name)

        c_single = client.post(
            "/api/v2/contents",
            json={
                "source_mode": "single",
                "topic": "Single Post Topic",
                "category": "services",
                "template_id": "signature-orange-1080",
                "platform": "LinkedIn",
                "format_id": "linkedin-landscape",
                "initial_version": {"headline": "Single Post Headline"},
            },
        )
        assert c_single.status_code == 201
        p_single = client.post(
            "/api/v2/posters",
            json={
                "content_id": c_single.json()["content_id"],
                "version_id": c_single.json()["versions"][0]["version_id"],
                "render_engine": "canvas_web",
                "output_format": "png",
                "data_url": tiny_png,
                "dimensions_width": 1200,
                "dimensions_height": 627,
            },
        )
        assert p_single.status_code == 201
        created_files.append(Path(settings.OUTPUT_DIR) / Path(p_single.json()["output_path"]).name)

        text_list = client.get("/api/v2/posters?source_mode=text_topics").json()
        assert len(text_list) == 1
        assert text_list[0]["source_mode"] == "text_topics"
        assert text_list[0]["original_keyword"] == "Cloud Computing Cost Optimization Strategies"

        all_list = client.get("/api/v2/posters").json()
        modes = {p["source_mode"] for p in all_list}
        assert {"text_topics", "single"}.issubset(modes)
    finally:
        for f in created_files:
            if f.exists():
                f.unlink()


def test_workspace_settings_and_brand_logo_persistence(db_client):
    from pathlib import Path
    from backend.app.config.settings import settings

    client, _session = db_client

    # Brand settings PUT + GET
    put_brand = client.put(
        "/api/v2/settings/brand",
        json={"setting_value": {"companyName": "TestCorp AI", "primaryColor": "#112233"}},
    )
    assert put_brand.status_code == 200, put_brand.text
    get_brand = client.get("/api/v2/settings/brand")
    assert get_brand.status_code == 200
    assert get_brand.json()["setting_value"]["companyName"] == "TestCorp AI"

    # Autopost schedule PUT + GET
    put_sched = client.put(
        "/api/v2/settings/autopost-schedule",
        json={"setting_value": {"approvalMode": "instant", "timeSlots": ["10:00 AM"]}},
    )
    assert put_sched.status_code == 200, put_sched.text
    get_sched = client.get("/api/v2/settings/autopost-schedule")
    assert get_sched.status_code == 200
    assert get_sched.json()["setting_value"]["approvalMode"] == "instant"

    # Brand logo upload
    tiny_png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00"
        b"\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    up = client.post(
        "/api/v2/brand/logo",
        files={"file": ("logo.png", tiny_png_bytes, "image/png")},
    )
    assert up.status_code == 200, up.text
    logo_url = up.json()["logo_url"]
    assert logo_url.startswith("/assets/logos/")
    logo_file = Path(settings.ASSETS_DIR) / "logos" / Path(logo_url).name
    assert logo_file.exists()
    logo_file.unlink()
