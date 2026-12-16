import json
from unittest.mock import MagicMock

import pytest

from backend.app.services.groq.groq_service import BackendGroqService


def _valid_groq_payload(headline: str = "Transform Operations With Intelligent AI Systems") -> dict:
    return {
        "detected_category": "services",
        "selected_template_id": "services-fixed-1080",
        "selection_reason": "Direct B2B AI services offering",
        "topic_intent": "service_promotion",
        "target_audience": "Enterprise technology leaders",
        "content_type": "service_promotion",
        "confidence_score": 0.94,
        "poster_content": {
            "eyebrow": "AI SERVICES",
            "headline": headline,
            "subheadline": "End-to-End Automation",
            "description": "Deploy reliable enterprise AI workflows tailored to your stack.",
            "section_heading": "OUR CAPABILITIES",
            "bullet_points": [
                "Custom LLM workflow orchestration",
                "Automated document intelligence",
                "Real-time operational analytics",
                "Secure enterprise API integration",
            ],
            "cta": "Get Free Quote",
            "key_message": "Build scalable AI systems.",
            "visual_concept": "Clean modern enterprise automation",
            "image_prompt": "Modern corporate AI engineering team collaborating in bright office",
        },
        "linkedin_caption": {
            "hook": "Modern teams need reliable AI workflows.",
            "body": "We help organizations automate repetitive operations with production-grade AI.",
            "cta": "Connect with our team to explore your roadmap.",
            "hashtags": ["#AIServices", "#Automation", "#EnterpriseAI"],
        },
    }


def _mock_response(status_code: int, body: dict | None = None, headers: dict | None = None):
    resp = MagicMock()
    resp.status_code = status_code
    resp.headers = headers or {}
    resp.json.return_value = body or {}
    return resp


@pytest.fixture
def svc():
    s = BackendGroqService()
    s.api_key = "test-key-not-secret"
    s.default_model = "qwen/qwen3.8-27b"
    s.reset_cooldowns()
    return s


def test_a_primary_rate_limited_cascades_to_120b(svc, monkeypatch):
    called_models = []

    def fake_post(url, headers=None, json=None, timeout=None):
        m = json["model"]
        called_models.append(m)
        if m == "qwen/qwen3.8-27b":
            return _mock_response(429, {"error": {"message": "Rate limit reached, try again in 5s"}})
        return _mock_response(200, {"choices": [{"message": {"content": json_lib.dumps(_valid_groq_payload())}}]})

    import json as json_lib
    monkeypatch.setattr("backend.app.services.groq.groq_service.requests.post", fake_post)
    monkeypatch.setattr("backend.app.services.groq.groq_service.time.sleep", lambda _s: None)

    res = svc.generate("AI Workflow Automation", selection_mode="auto")
    assert res.success is True
    assert res.model_used == "openai/gpt-oss-120b"
    assert called_models == ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"]


def test_b_last_fallback_429_no_duplicate_second_gen_loop(svc, monkeypatch):
    called_models = []

    def fake_post(url, headers=None, json=None, timeout=None):
        called_models.append(json["model"])
        return _mock_response(429, {"error": {"message": "Rate limit reached, try again in 3s"}})

    monkeypatch.setattr("backend.app.services.groq.groq_service.requests.post", fake_post)
    monkeypatch.setattr("backend.app.services.groq.groq_service.time.sleep", lambda _s: None)

    res = svc.generate("AI Workflow Automation", selection_mode="auto")
    assert res.success is False
    assert "429" in (res.error or "")
    # qwen: 1 try, 120b: 1 try, 20b (last model): exactly 3 tries (NOT 6)
    assert called_models == [
        "qwen/qwen3.8-27b",
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "openai/gpt-oss-20b",
        "openai/gpt-oss-20b",
    ]


def test_c_cooldown_skips_model_and_recovers_after_expiry(svc, monkeypatch):
    fake_clock = [1000.0]
    monkeypatch.setattr("backend.app.services.groq.groq_service.time.monotonic", lambda: fake_clock[0])
    monkeypatch.setattr("backend.app.services.groq.groq_service.time.sleep", lambda _s: None)

    called = []

    def fake_post(url, headers=None, json=None, timeout=None):
        m = json["model"]
        called.append(m)
        if m == "qwen/qwen3.8-27b" and fake_clock[0] < 1005.0:
            return _mock_response(429, {}, headers={"Retry-After": "5"})
        return _mock_response(200, {"choices": [{"message": {"content": json_lib.dumps(_valid_groq_payload())}}]})

    import json as json_lib
    monkeypatch.setattr("backend.app.services.groq.groq_service.requests.post", fake_post)

    # Keyword 1: qwen hits 429 (Retry-After: 5) -> cascades to 120b
    r1 = svc.generate("AI Consulting Services")
    assert r1.success is True
    assert r1.model_used == "openai/gpt-oss-120b"
    assert called == ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"]

    # Keyword 2 while qwen is still in cooldown -> qwen is skipped immediately
    called.clear()
    fake_clock[0] = 1002.0
    r2 = svc.generate("Cloud Migration Services")
    assert r2.success is True
    assert r2.model_used == "openai/gpt-oss-120b"
    assert called == ["openai/gpt-oss-120b"]

    # Keyword 3 after cooldown expires -> qwen is eligible again
    called.clear()
    fake_clock[0] = 1010.0
    r3 = svc.generate("Custom Software Services")
    assert r3.success is True
    assert r3.model_used == "qwen/qwen3.8-27b"
    assert called == ["qwen/qwen3.8-27b"]


def test_d_validation_failure_cascades_to_next_model(svc, monkeypatch):
    called = []
    prompts_seen = []

    def fake_post(url, headers=None, json=None, timeout=None):
        m = json["model"]
        called.append(m)
        prompts_seen.append(json["messages"][1]["content"])
        if m == "qwen/qwen3.8-27b":
            # Copies the input keyword -> triggers headline originality validation error
            bad = _valid_groq_payload(headline="Secure and Scalable Cloud Infrastructure")
            return _mock_response(200, {"choices": [{"message": {"content": json_lib.dumps(bad)}}]})
        good = _valid_groq_payload(headline="Modernize Enterprise Cloud Operations")
        return _mock_response(200, {"choices": [{"message": {"content": json_lib.dumps(good)}}]})

    import json as json_lib
    monkeypatch.setattr("backend.app.services.groq.groq_service.requests.post", fake_post)

    res = svc.generate("Secure and Scalable Cloud Infrastructure")
    assert res.success is True
    assert res.model_used == "openai/gpt-oss-120b"
    # qwen tried twice (initial + controlled regen), then cascaded to 120b with validation feedback
    assert called == ["qwen/qwen3.8-27b", "qwen/qwen3.8-27b", "openai/gpt-oss-120b"]
    assert "VALIDATION" in prompts_seen[-1].upper() or "headline" in prompts_seen[-1].lower()


def test_e_all_models_fail_validation_no_fabricated_content(svc, monkeypatch):
    called = []

    def fake_post(url, headers=None, json=None, timeout=None):
        called.append(json["model"])
        bad = _valid_groq_payload(headline="Secure and Scalable Cloud Infrastructure")
        return _mock_response(200, {"choices": [{"message": {"content": json_lib.dumps(bad)}}]})

    import json as json_lib
    monkeypatch.setattr("backend.app.services.groq.groq_service.requests.post", fake_post)

    res = svc.generate("Secure and Scalable Cloud Infrastructure")
    assert res.success is False
    assert res.data is None
    assert "validation failed" in (res.error or "").lower()
    assert called == [
        "qwen/qwen3.8-27b",
        "qwen/qwen3.8-27b",
        "openai/gpt-oss-120b",
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "openai/gpt-oss-20b",
    ]


def test_f_and_g_batch_isolation_retry_and_no_duplicate_posters(monkeypatch):
    import os
    from uuid import UUID
    from sqlalchemy import select
    from backend.app.db.session import SessionLocal
    from backend.app.models.content_v2 import BulkBatchItem, PosterV2
    from backend.app.repositories import content_v2_repo
    from backend.app.schemas.content_v2 import BulkBatchItemInput, BulkBatchStartRequest, PosterV2Create
    from backend.app.services import bulk_job_runner

    if not os.environ.get("POSTCRAFT_DB_NAME"):
        pytest.skip("Isolated test DB env POSTCRAFT_DB_NAME not set")

    db = SessionLocal()
    try:
        detail = content_v2_repo.create_batch_with_items(
            db,
            BulkBatchStartRequest(
                source_filename="isolation_test.xlsx",
                brand_context={"companyName": "InfiniteTech AI"},
                items=[
                    BulkBatchItemInput(
                        row_number=1,
                        keyword_id="KW-ISO-1",
                        original_keyword="AI Workflow Automation",
                        category="services",
                        template_id="services-fixed-1080",
                        platform="LinkedIn",
                        format_id="linkedin-landscape",
                        dimensions_width=1200,
                        dimensions_height=627,
                    ),
                    BulkBatchItemInput(
                        row_number=2,
                        keyword_id="KW-ISO-2",
                        original_keyword="Rate Limited Keyword",
                        category="services",
                        template_id="signature-orange-1080",
                        platform="X (Twitter)",
                        format_id="x-landscape",
                        dimensions_width=1200,
                        dimensions_height=675,
                    ),
                    BulkBatchItemInput(
                        row_number=3,
                        keyword_id="KW-ISO-3",
                        original_keyword="Cloud Modernization",
                        category="services",
                        template_id="signature-orange-1080",
                        platform="Instagram",
                        format_id="instagram-square",
                        dimensions_width=1080,
                        dimensions_height=1080,
                    ),
                ],
            ),
        )
        batch_id = detail.batch_id
    finally:
        db.close()

    gen_calls = []
    fail_once = [True]

    def fake_generate(topic, **kwargs):
        gen_calls.append(topic)
        from backend.app.schemas.groq import GroqGenerateResponse
        if "Rate Limited" in topic and fail_once[0]:
            fail_once[0] = False
            return GroqGenerateResponse(
                success=False,
                model_used="openai/gpt-oss-20b",
                error="Groq API generation failed: Model openai/gpt-oss-20b rate limited (HTTP 429)",
            )
        return GroqGenerateResponse(
            success=True,
            model_used="openai/gpt-oss-120b",
            data={
                "headline": f"Original Headline for {topic}",
                "subheadline": "Enterprise Solutions",
                "description": "Production-ready automation.",
                "points": ["Fast", "Reliable", "Scalable"],
                "cta": "Learn More",
                "caption": "Caption body",
                "hashtags": ["#AI"],
                "detected_category": "services",
                "selected_template_id": "services-fixed-1080",
            },
        )

    monkeypatch.setattr("backend.app.services.bulk_job_runner.backend_groq_service.generate", fake_generate)
    monkeypatch.setattr("backend.app.services.bulk_job_runner.time.sleep", lambda _s: None)

    # Run synchronous loop to completion
    bulk_job_runner._process_batch_loop(batch_id)

    db2 = SessionLocal()
    try:
        after = content_v2_repo.get_batch_detail(db2, batch_id)
        by_kw = {i.keyword_id: i for i in after.items}
        assert by_kw["KW-ISO-1"].status == "completed"
        assert by_kw["KW-ISO-2"].status == "failed"
        assert by_kw["KW-ISO-3"].status == "completed"

        # Save poster for KW-ISO-1 twice (idempotency check)
        p1 = content_v2_repo.create_poster_metadata(
            db2,
            PosterV2Create(
                content_id=by_kw["KW-ISO-1"].content_id,
                render_engine="canvas_web",
                output_format="png",
                output_path="/output_posters/iso_1.png",
                dimensions_width=1200,
                dimensions_height=627,
            ),
        )
        p2 = content_v2_repo.create_poster_metadata(
            db2,
            PosterV2Create(
                content_id=by_kw["KW-ISO-1"].content_id,
                render_engine="canvas_web",
                output_format="png",
                output_path="/output_posters/iso_1.png",
                dimensions_width=1200,
                dimensions_height=627,
            ),
        )
        assert p1.poster_id == p2.poster_id

        # Retry failed KW-ISO-2 -> completed items KW-ISO-1 & KW-ISO-3 must NOT be regenerated
        gen_calls.clear()
        content_v2_repo.requeue_failed_items(db2, batch_id)
    finally:
        db2.close()

    bulk_job_runner._process_batch_loop(batch_id)
    assert gen_calls == ["Rate Limited Keyword"]

    db3 = SessionLocal()
    try:
        final_b = content_v2_repo.get_batch_detail(db3, batch_id)
        assert final_b.status == "completed"
        assert final_b.completed_rows == 3
        posters_for_kw1 = db3.execute(
            select(PosterV2).where(PosterV2.content_id == UUID(str(final_b.items[0].content_id)))
        ).scalars().all()
        assert len(posters_for_kw1) == 1
    finally:
        db3.close()
