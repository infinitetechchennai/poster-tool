import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.config.settings import settings
from backend.app.schemas.groq import (
    DualOutputContract,
    PosterContent,
    LinkedInCaption,
    GenerationMetadata,
    GroqGenerateRequest,
    GroqGenerateResponse
)
from backend.app.services.groq.groq_service import BackendGroqService, BASE_SYSTEM_PROMPT

client = TestClient(app)

MOCK_RAW_RESPONSE = {
    "category": "services",
    "topic": "Cloud Architecture Modernization",
    "platform": "linkedin",
    "poster_content": {
        "eyebrow": "ENTERPRISE ARCHITECTURE",
        "headline": "Modernize Cloud Infrastructure With Zero Downtime",
        "subheadline": "Scale distributed microservices with enterprise resiliency.",
        "key_message": "Build high-velocity systems that adapt dynamically to enterprise workloads.",
        "highlight_metric": None,
        "badges": ["Cloud Native", "Kubernetes", "Event-Driven", "Distributed Systems"],
        "call_to_action": "Explore Architecture →",
        "visual_concept": "Isometric network nodes in obsidian glass with volumetric cyan lighting",
        "image_prompt": "Isometric 3D render of network nodes, clean composition"
    },
    "linkedin_caption": {
        "hook": "Is your legacy infrastructure throttling your engineering velocity?",
        "body": [
            "Monolithic systems often accumulate hidden architectural debt that slows release cycles.",
            "Modernizing towards event-driven microservices unlocks decoupled deployments and high reliability."
        ],
        "key_points": [
            "Decouple synchronous dependencies with asynchronous queues.",
            "Enforce automated failover and self-healing across clusters.",
            "Implement comprehensive telemetry for distributed tracing."
        ],
        "call_to_action": "Interested in enterprise architecture patterns? Let us know in the comments.",
        "hashtags": ["#CloudArchitecture", "#DevOps", "#DistributedSystems", "#EnterpriseIT"]
    },
    "generation_metadata": {
        "content_type": "services",
        "tone": "professional",
        "target_audience": "business_decision_makers"
    }
}

class TestGroqSecurityAndFactualAccuracy:
    
    def test_missing_backend_api_key(self):
        """When backend has no API key configured, it returns an error gracefully without throwing."""
        service = BackendGroqService()
        with patch.object(service, 'api_key', None):
            res = service.generate(topic="AI Security", category="knowledge")
            assert res.success is False
            assert "not configured" in res.error.lower()
            assert res.data is None
            assert res.dual_output is None

    def test_backend_api_failure_fallback_and_handling(self):
        """When Groq API calls fail (e.g. 500 error on all models), it returns a friendly error."""
        service = BackendGroqService()
        with patch("requests.post") as mock_post:
            mock_post.return_value = MagicMock(status_code=500, text="Internal Server Error")
            res = service.generate(topic="AI Security", category="knowledge")
            assert res.success is False
            assert "failed" in res.error.lower()

    def test_fastapi_endpoint_success_and_no_key_leakage(self):
        """Endpoint generates response and never exposes API key in response body."""
        with patch("backend.app.services.groq.groq_service.backend_groq_service.generate") as mock_gen:
            mock_gen.return_value = GroqGenerateResponse(
                success=True,
                data={"headline": "Secure AI", "salary": None},
                dual_output=DualOutputContract(
                    category="knowledge",
                    topic="Secure AI",
                    platform="linkedin",
                    poster_content=PosterContent(
                        eyebrow="SECURITY ARCHITECTURE",
                        headline="Secure AI",
                        subheadline="Architecting defense-in-depth for enterprise LLMs.",
                        key_message="Security first.",
                        highlight_metric=None,
                        badges=["Zero-Trust", "Governance", "Redaction"],
                        call_to_action="Learn More →",
                        visual_concept="Obsidian glass security node",
                        image_prompt="Obsidian glass node, no text, no letters, no logos"
                    ),
                    linkedin_caption=LinkedInCaption(
                        hook="How safe is your enterprise LLM pipeline?",
                        body=["Protecting proprietary prompts and model weights is critical."],
                        key_points=["Redact PII at the gateway."],
                        call_to_action="Connect with our security architects.",
                        hashtags=["#AISecurity", "#CyberSecurity"]
                    ),
                    generation_metadata=GenerationMetadata(
                        content_type="knowledge",
                        tone="professional",
                        target_audience="business_decision_makers"
                    )
                )
            )
            response = client.post("/api/content/generate-groq", json={"topic": "Secure AI", "category": "knowledge"})
            assert response.status_code == 200
            json_data = response.json()
            assert json_data["success"] is True
            # Verify no secret key leakage
            raw_text = response.text
            assert "gsk_" not in raw_text
            assert settings.GROQ_API_KEY not in raw_text if settings.GROQ_API_KEY else True

    def test_all_seven_category_schemas_and_normalization(self):
        """All 7 categories normalize properly into DualOutputContract and legacy post format."""
        service = BackendGroqService()
        categories = ["hiring", "product", "knowledge", "services", "festival", "education", "career-roadmap"]
        for cat in categories:
            contract = service.normalize_dual_output(MOCK_RAW_RESPONSE, topic="Test Topic", category=cat)
            assert contract.category == cat
            assert isinstance(contract.poster_content, PosterContent)
            assert isinstance(contract.linkedin_caption, LinkedInCaption)
            assert len(contract.poster_content.badges) >= 3
            assert "no text" in contract.poster_content.image_prompt
            assert "no letters" in contract.poster_content.image_prompt
            assert "no logos" in contract.poster_content.image_prompt

            legacy = service.format_legacy_post(contract)
            assert "headline" in legacy
            assert "caption" in legacy
            assert "imagePrompt" in legacy
            assert "keyPoints" in legacy

    def test_hiring_no_salary_rule(self):
        """Hiring generation never invents salary when unsupplied by the user."""
        service = BackendGroqService()
        raw = dict(MOCK_RAW_RESPONSE)
        raw["category"] = "hiring"
        raw["poster_content"] = dict(MOCK_RAW_RESPONSE["poster_content"])
        raw["poster_content"]["highlight_metric"] = None
        
        contract = service.normalize_dual_output(raw, topic="Lead Data Engineer", category="hiring")
        assert contract.poster_content.highlight_metric is None
        
        legacy = service.format_legacy_post(contract)
        assert legacy["salary"] is None

    def test_image_prompt_negative_enforcement(self):
        """Image prompt must strictly include negative constraints (no text, no letters, no logos)."""
        service = BackendGroqService()
        raw = dict(MOCK_RAW_RESPONSE)
        raw["poster_content"] = dict(MOCK_RAW_RESPONSE["poster_content"])
        raw["poster_content"]["image_prompt"] = "Enterprise server rack visual with text saying Welcome"
        
        contract = service.normalize_dual_output(raw, topic="Data Architecture", category="services")
        prompt = contract.poster_content.image_prompt.lower()
        assert "text saying" not in prompt
        assert "no text" in prompt
        assert "no letters" in prompt
        assert "no logos" in prompt

    def test_strict_factual_accuracy_system_prompt(self):
        """Verify system prompt contains the Phase 3 Universal Base System Prompt anti-fabrication rules."""
        assert "UNIVERSAL BASE SYSTEM PROMPT — POSTCRAFT AI" in BASE_SYSTEM_PROMPT
        assert "## 3. Distinguish Facts From Creative Language" in BASE_SYSTEM_PROMPT
        assert "Never fabricate:" in BASE_SYSTEM_PROMPT
        assert "Do not invent" in BASE_SYSTEM_PROMPT

    def test_phase3_no_hardcoded_fallbacks_when_omitted(self):
        """Missing optional fields in Groq JSON must stay empty/null — never invented."""
        service = BackendGroqService()
        sparse_raw = {
            "category": "product",
            "detected_category": "product",
            "extracted_subject": "Mobile App for Small Business Owners",
            "poster_content": {
                "headline": "Built for Growing Small Businesses",
                "subheadline": "Simplify operations from your phone",
                "product_name": None,
                "features": [],
                "stages": [],
                "badges": [],
                "call_to_action": "Learn More"
            },
            "linkedin_caption": {
                "hook": "Managing a small business from anywhere matters.",
                "body": ["Many small teams juggle disconnected workflows on mobile devices."],
                "key_points": [],
                "call_to_action": "What workflow slows your team down most?",
                "hashtags": ["#SmallBusiness"]
            }
        }
        contract = service.normalize_dual_output(
            sparse_raw,
            topic="Introducing a mobile application for small business owners.",
            category="product",
        )
        assert contract.poster_content.product_name is None
        assert contract.poster_content.features == []
        assert contract.poster_content.stages == []
        assert contract.poster_content.badges == []
        assert contract.poster_content.highlight_metric is None
        assert contract.linkedin_caption.key_points == []

        legacy = service.format_legacy_post(contract)
        assert legacy["productName"] is None
        assert legacy["features"] == []
        assert legacy["stages"] == []
        assert legacy["keyPoints"] == []
        assert legacy["techStack"] == []
        assert legacy["poster_content"]["badges"] == []
        assert legacy["salary"] is None
        assert legacy["jobType"] is None

    def test_phase3_metric_validation_and_category_authority(self):
        """Bare years/timestamps are rejected; caller category stays authoritative."""
        service = BackendGroqService()
        assert service.validate_highlight_metric("2 AM", "Debugging at 2 AM", None, None) is None
        assert service.validate_highlight_metric("2026", "Hiring engineer in 2026", None, None) is None
        assert service.validate_highlight_metric("+284%", "Cloud observability tool", None, None) is None
        assert service.validate_highlight_metric("15 LPA", "Hiring Backend Engineer 15 LPA", None, None) == "15 LPA"

        mismatched = dict(MOCK_RAW_RESPONSE)
        mismatched["category"] = "product"
        mismatched["detected_category"] = "product"
        contract = service.normalize_dual_output(mismatched, topic="Cloud Architecture Advisory", category="services")
        assert contract.category == "services"
        assert contract.generation_metadata.category_mismatch_recorded is not None

    def test_phase3_ambiguous_prompt_triggers_clarification(self):
        """Ambiguous requests trigger friendly clarification instead of inventing subjects."""
        service = BackendGroqService()
        with patch.object(service, "api_key", "gsk_test_dummy"):
            res = service.generate(topic="Create a poster for our company.", category="knowledge")
            assert res.success is True
            assert res.requires_clarification is True
            assert res.clarification_question

    def test_phase3_controlled_regeneration_then_error(self):
        """Validation triggers one retry with validation_feedback, and returns error if retry still fails."""
        import json as _json
        service = BackendGroqService()
        bad_payload = {
            "category": "product",
            "detected_category": "product",
            "extracted_subject": "Mobile App",
            "poster_content": {
                "headline": "Introducing a mobile application for small business owners.",
                "subheadline": "Simplify operations",
                "product_name": "InventedBrandX",
                "call_to_action": "Learn More"
            },
            "linkedin_caption": {
                "hook": "Small teams deserve simple mobile tools.",
                "body": ["Built for busy owners on the move."],
                "call_to_action": "Try it today."
            }
        }
        good_payload = {
            "category": "product",
            "detected_category": "product",
            "extracted_subject": "Mobile App for Small Business Owners",
            "poster_content": {
                "headline": "Smart Operations in Your Pocket",
                "subheadline": "Streamline daily tasks for small businesses",
                "product_name": None,
                "features": [],
                "badges": [],
                "call_to_action": "Get Early Access"
            },
            "linkedin_caption": {
                "hook": "Running a small business means wearing ten hats at once.",
                "body": ["We built a streamlined mobile experience focused on clarity and speed for small teams."],
                "key_points": [],
                "call_to_action": "Share what mobile workflow matters most to you.",
                "hashtags": ["#SmallBusiness", "#MobileApp"]
            }
        }

        with patch.object(service, "api_key", "gsk_test_dummy"), patch("requests.post") as mock_post:
            mock_resp_bad = MagicMock(status_code=200)
            mock_resp_bad.json.return_value = {"choices": [{"message": {"content": _json.dumps(bad_payload)}}]}
            mock_resp_good = MagicMock(status_code=200)
            mock_resp_good.json.return_value = {"choices": [{"message": {"content": _json.dumps(good_payload)}}]}
            mock_post.side_effect = [mock_resp_bad, mock_resp_good]

            res = service.generate(
                topic="Introducing a mobile application for small business owners.",
                category="product"
            )
            assert res.success is True
            assert mock_post.call_count == 2
            assert res.data["productName"] is None
            assert res.data["headline"] == "Smart Operations in Your Pocket"

        with patch.object(service, "api_key", "gsk_test_dummy"), patch("requests.post") as mock_post2:
            mock_resp_bad2 = MagicMock(status_code=200)
            mock_resp_bad2.json.return_value = {"choices": [{"message": {"content": _json.dumps(bad_payload)}}]}
            mock_post2.side_effect = [mock_resp_bad2, mock_resp_bad2]

            res2 = service.generate(
                topic="Introducing a mobile application for small business owners.",
                category="product"
            )
            assert res2.success is False
            assert "validation" in (res2.error or "").lower()
