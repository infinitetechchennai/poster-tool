import pytest
from backend.app.services.groq.groq_service import backend_groq_service


CATEGORY_TOPICS = [
    ("services", "Cloud Migration & DevOps Consulting", "services-fixed-1080", "Accelerate Cloud Migration & DevOps Delivery", "Modernize infrastructure with automated CI/CD pipelines.", "Automate deployments and scale reliably.", ["Cloud Migration Strategy", "Automated CI/CD Pipelines", "Infrastructure as Code"], "Start Your Project", "cloud consulting"),
    ("product", "Smart Invoice & Expense Automation App", "signature-orange-1080", "Automate Invoicing and Expense Tracking Effortlessly", "Capture receipts, generate invoices, and route approvals in one app.", "Reduce manual accounting overhead every month.", ["Instant receipt scanning", "Automated invoice generation", "Fast approval routing"], "Try the App", "invoice-app"),
    ("hiring", "Senior Full Stack React and Python Engineer", "hiring-master-1080", "Hiring Senior Full Stack React & Python Engineer", "Join our engineering team to build scalable React and Python web platforms.", "Work with modern cloud-native architecture.", ["Strong React and TypeScript skills", "Production Python API experience", "Collaborative engineering mindset"], "Apply Now", "hiring"),
    ("education", "Applied Generative AI & LLM Engineering Bootcamp", "signature-orange-1080", "Master Applied Generative AI & LLM Engineering", "Hands-on cohort training engineers to build and deploy production LLM systems.", "Graduate with real-world LLM deployment experience.", ["Prompt engineering fundamentals", "RAG pipeline architecture", "Production LLM deployment"], "Explore Curriculum", "education"),
    ("festival", "Happy Pongal Harvest Celebration", "festival-universal-1080", "Wishing You a Joyous Pongal Harvest", "Pongal celebrates the harvest, gratitude, and warmth shared with family and community.", "May this harvest season bring abundance and peace.", ["Traditional sweet pongal shared with family", "Honoring nature and harvest abundance", "Warm wishes for a prosperous year"], "Celebrate Together", "pongal"),
    ("knowledge", "Why Enterprise AI Demands Secure Data Architecture", "signature-orange-1080", "Why Enterprise AI Needs Secure Data Architecture", "Reliable enterprise AI starts with governed, compliant, and resilient data pipelines.", "Security-first architecture protects every AI initiative.", ["Data integrity safeguards model accuracy", "Zero-trust controls reduce breach risk", "Scalable governance supports compliance"], "Explore Insights", "ai-ml"),
    ("career-roadmap", "A Backend Engineer's Journey from Monolith to Microservices", "signature-orange-1080", "Scaling Backend Systems from Monolith to Microservices", "Practical lessons from decomposing a growing monolith into resilient services.", "Incremental domain boundaries prevent distributed chaos.", ["Define clear service boundaries", "Automate testing before splitting", "Monitor distributed latency closely"], "Read Story", "software"),
]


@pytest.mark.parametrize(
    "category,topic,tpl,headline,desc,sec_msg,kps,cta,img_kw",
    CATEGORY_TOPICS,
)
def test_category_isolation_and_contract_fields(category, topic, tpl, headline, desc, sec_msg, kps, cta, img_kw):
    parsed = {
        "detected_category": category,
        "selected_template_id": tpl,
        "selection_reason": f"Matched {category}",
        "topic_intent": f"{category}_intent",
        "target_audience": "Professionals",
        "content_type": category,
        "confidence_score": 0.95,
        "interpreted_intent": topic,
        "extracted_subject": topic,
        "missing_information": [],
        "requires_clarification": False,
        "category": category,
        "topic": topic,
        "poster_content": {
            "eyebrow": category.upper(),
            "headline": headline,
            "subheadline": desc,
            "description": desc,
            "key_message": sec_msg,
            "secondary_message": sec_msg,
            "key_points": kps,
            "badges": kps[:3],
            "call_to_action": cta,
            "visual_concept": f"Editorial visual for {topic}",
            "image_keyword": img_kw,
            "image_prompt": f"Clean editorial visual representing {topic}, no text",
        },
        "linkedin_caption": {
            "hook": f"{headline} — key perspective.",
            "body": [f"{desc} {sec_msg} Practical context for {topic}."],
            "key_points": kps,
            "call_to_action": cta,
            "hashtags": ["#Tech", "#PostCraft"],
        },
    }

    dual = backend_groq_service.normalize_dual_output(parsed, topic, category, brand={})
    errors = backend_groq_service.validate_generated_output(dual, parsed, topic, category, brand={})
    assert errors == [], f"Unexpected validation errors for {category}: {errors}"

    legacy = backend_groq_service.format_legacy_post(dual, brand={}, topic=topic)
    assert legacy["detected_category"] == category
    assert legacy["selected_template_id"] == tpl
    assert legacy["headline"] == headline
    assert legacy["secondaryMessage"] == sec_msg
    assert legacy["image_keyword"] == img_kw

    if category != "festival":
        assert legacy["festiveTitle"] is None
    if category != "services":
        assert legacy["serviceName"] is None
    if category != "hiring":
        assert legacy["role"] is None
    if category != "product":
        assert legacy["productName"] is None


def test_sequence_festival_knowledge_product_hiring_festival_isolated():
    sequence = [CATEGORY_TOPICS[4], CATEGORY_TOPICS[5], CATEGORY_TOPICS[1], CATEGORY_TOPICS[2], CATEGORY_TOPICS[4]]
    outputs = []
    for category, topic, tpl, headline, desc, sec_msg, kps, cta, img_kw in sequence:
        parsed = {
            "detected_category": category,
            "selected_template_id": tpl,
            "interpreted_intent": topic,
            "extracted_subject": topic,
            "category": category,
            "topic": topic,
            "poster_content": {
                "eyebrow": category.upper(),
                "headline": headline,
                "subheadline": desc,
                "description": desc,
                "key_message": sec_msg,
                "secondary_message": sec_msg,
                "key_points": kps,
                "badges": kps[:3],
                "call_to_action": cta,
                "visual_concept": f"Editorial visual for {topic}",
                "image_keyword": img_kw,
                "image_prompt": f"Clean editorial visual representing {topic}, no text",
            },
            "linkedin_caption": {
                "hook": f"{headline} — key perspective.",
                "body": [f"{desc} {sec_msg} Practical context for {topic}."],
                "key_points": kps,
                "call_to_action": cta,
                "hashtags": ["#Tech"],
            },
        }
        dual = backend_groq_service.normalize_dual_output(parsed, topic, category, brand={})
        legacy = backend_groq_service.format_legacy_post(dual, brand={}, topic=topic)
        outputs.append(legacy)

    # Festival (index 0) and Knowledge (index 1) must be completely distinct
    assert outputs[0]["detected_category"] == "festival"
    assert outputs[1]["detected_category"] == "knowledge"
    assert outputs[0]["headline"] != outputs[1]["headline"]
    assert outputs[1]["festiveTitle"] is None
    assert "pongal" not in outputs[1]["headline"].lower()
    assert "pongal" not in outputs[1]["description"].lower()
    # Returning to Festival (index 4) has no hiring/product leakage
    assert outputs[4]["detected_category"] == "festival"
    assert outputs[4]["role"] is None
    assert outputs[4]["productName"] is None
