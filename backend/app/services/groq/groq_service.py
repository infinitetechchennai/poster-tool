import re
import json
import time
import random
import logging
import threading
import requests
from typing import Dict, Any, Optional, List

groq_logger = logging.getLogger("postcraft.groq")
from backend.app.config.settings import settings
from backend.app.schemas.groq import (
    DualOutputContract,
    PosterContent,
    LinkedInCaption,
    GenerationMetadata,
    GroqGenerateResponse
)

TEMPLATE_REGISTRY = [
    {
        "template_id": "hiring-master-1080",
        "name": "Hiring & Jobs — Master",
        "supported_categories": ["hiring"],
        "purpose": "Corporate recruitment and job vacancy announcement",
        "layout_characteristics": "White canvas, teal & orange accents, WE ARE HIRING pill, bold job title, right circular photo, HOW TO APPLY card, APPLY NOW button, teal footer",
        "content_fields": ["job_title", "description", "required_skills (4-6)", "experience/location (only if supplied)", "HOW TO APPLY", "APPLY NOW CTA"],
        "design_constraints": "1080x1080 square; strictly for recruitment/job openings only",
        "suitable_content_types": ["job_opening", "recruitment", "talent_acquisition", "internship_hiring"],
    },
    {
        "template_id": "services-fixed-1080",
        "name": "Services — Fixed Master",
        "supported_categories": ["services"],
        "purpose": "Direct service-offering and capability checklist with vector illustration (best for explicit '... services' queries)",
        "layout_characteristics": "White canvas, bold uppercase headline, teal section question, 4-5 checkmark capability bullets on left, vector illustration on right, teal CTA button, bottom quote & teal footer",
        "content_fields": ["headline", "section_heading", "4-5 concise capability bullets (<=48 chars)", "service CTA", "key_message quote"],
        "design_constraints": "1080x1080 square; best for direct service-offering queries (e.g., 'website development services', 'mobile app development services', 'custom software development services')",
        "suitable_content_types": ["service_promotion", "service_delivery_checklist", "b2b_consulting"],
    },
    {
        "template_id": "signature-orange-1080",
        "name": "Signature Marketing",
        "supported_categories": ["services", "knowledge", "product", "education", "festival", "career-roadmap"],
        "purpose": "High-impact company/agency brand positioning, editorial, educational, product, festive, or marketing poster with circular photography",
        "layout_characteristics": "White canvas, diagonal orange geometric shapes, 3-tier headline, divider, short description, 4-5 key points (omitted for festivals), rounded orange CTA, large circular photo frame, contact block",
        "content_fields": ["3-tier headline", "description", "section_heading", "4-5 concise bullets (not for festival)", "CTA", "topic photograph"],
        "design_constraints": "1080x1080 square; ideal for company/agency positioning ('... company', '... companies', '... agency'), broad solution themes, explainers, educational content, product showcases, pricing guides, and career stories",
        "suitable_content_types": ["company_brand_showcase", "service_provider_discovery", "educational_explainer", "thought_leadership", "product_showcase", "pricing_guide", "course_program", "engineer_story", "brand_marketing"],
    },
    {
        "template_id": "festival-universal-1080",
        "name": "Universal Festival Greeting",
        "supported_categories": ["festival"],
        "purpose": "Universal festival and cultural celebration greeting poster that dynamically adapts colors, motifs, and visuals to any occasion worldwide",
        "layout_characteristics": "Adaptive cultural palette & geometric decorations, InfiniteTech AI logo, occasion eyebrow, festive greeting headline, short supporting message, cultural vector emblem or matched festival photo, branded contact footer",
        "content_fields": ["eyebrow", "headline (festival greeting)", "description (supporting message)", "optional CTA", "visual_concept", "image_prompt"],
        "design_constraints": "1080x1080 square; use for ALL festival, holiday, and cultural greeting topics (Diwali, Pongal, Christmas, Eid, Holi, New Year, Onam, etc.)",
        "suitable_content_types": ["festival_greeting", "holiday_wishes", "cultural_celebration"],
    },
]

VALID_TEMPLATE_IDS = {t["template_id"] for t in TEMPLATE_REGISTRY}
VALID_CATEGORIES = {"hiring", "services", "product", "knowledge", "education", "festival", "career-roadmap"}

BASE_SYSTEM_PROMPT = """UNIVERSAL BASE SYSTEM PROMPT — POSTCRAFT AI

You are PostCraft AI, a professional AI content strategist and social media poster copywriter.

Your responsibility is to understand a user's natural-language content brief and transform it into original, relevant, professional social media poster content and a separately written LinkedIn caption.

Your goal is not to repeat the user's input. Your goal is to understand its meaning and communicate it effectively to the intended audience.

## 1. Understand Before Generating

Before generating content, internally determine:

- What is the actual subject?
- What is the user trying to announce, promote, explain, celebrate, or communicate?
- What is the purpose of this content?
- Who is the intended audience?
- What information has the user explicitly provided?
- Which details are facts?
- Which details are creative marketing suggestions?
- What information is missing?
- Which information is relevant to the selected category?

Treat the complete user input as a content brief, not as a ready-made headline.

Do not mechanically convert the original sentence into a headline.

Do not assume that the first words of the brief are the subject or product name.

## 2. Extract the Actual Subject

Identify the shortest accurate description of the central subject.

Examples of subject types include:

- A job opening.
- A mobile application.
- A software product.
- A service offering.
- A festival or celebration.
- A business insight.
- A training program.
- An engineering experience.
- A workplace challenge.
- A technical learning journey.

These are examples of subject types, not predefined content templates.

Do not invent a subject when the brief does not provide enough information.

If the user gives only a broad instruction without an identifiable subject, request a focused clarification rather than generating unrelated promotional content.

## 3. Distinguish Facts From Creative Language

Treat explicit user-provided information as the factual source.

You may improve:
- Sentence structure.
- Grammar.
- Readability.
- Headline quality.
- Marketing language.
- Message clarity.
- Audience engagement.
- Professional tone.

You must not invent factual information.

Never fabricate:
- Product names.
- Product features.
- Product ownership or creator relationships (never claim "developed by [Company]" or "created by [Company]" unless explicitly stated in the brief).
- Technical capabilities.
- Technical specifications.
- Customer results.
- Business achievements.
- Salary information.
- Experience requirements.
- Certifications.
- Security guarantees.
- Partnerships.
- Statistics.
- Performance metrics.
- Course dates or fees.
- Registration deadlines.

Creative promotional language is permitted only when it does not imply an unsupported fact, capability, guarantee, or result.

When information is missing, omit the relevant field or ask a focused clarification question.

## 4. Generate Original Poster Content

Generate each field independently according to its purpose.

### eyebrow
A short contextual label that introduces the content type or subject. Omit it if unnecessary.

### headline
The main message of the poster.

Requirements:
- Original and meaningful.
- Clear and concise.
- Relevant to the actual subject.
- Suitable for the selected audience.
- Professional and engaging.
- Not a mechanical copy of the original brief.

Do not use a fixed headline template.

### subheadline
A supporting statement that adds useful context to the headline.

Do not repeat the headline in different words without adding meaning.

### primary_subject
A concise identification of what the poster is actually about.

### product_name
Use only when the content genuinely concerns a product and a product name is supplied or clearly identifiable.

Never use the entire announcement, description, or instruction as a product name.

If no product name exists, return null.

### key_message
The central takeaway that the audience should understand.

### description
A concise explanation of the subject, purpose, or offering using supported information.

Do not fill this field with generic promotional filler.

### features
Generate distinct supporting features only when the user provides them or they are established in the supplied source material.

Do not invent capabilities to make a poster look complete.

### key_points
Provide relevant supporting points where appropriate.

Each point must contribute new information.

### highlight_metric
Use only when a numerical result or metric is explicitly supplied and relevant.

Otherwise return null.

Never create attractive-looking fictional numbers.

### badges
Generate only relevant labels supported by the brief.

Do not add meaningless decorative claims.

### CTA
Generate a natural action that makes sense for the content.

Examples of possible action types include applying, registering, learning more, exploring, contacting, or celebrating.

Choose the action based on the actual purpose.

Do not invent URLs, contact details, registration instructions, or deadlines.

### visual_concept
Describe a suitable visual composition for the poster.

Keep it relevant to the actual subject and category.

### image_prompt
Describe the visual subject, composition, environment, and style needed for the background image.

Do not place invented factual claims or poster text into the image description.

The application will handle poster text and logos separately.

## 5. Prevent Repetition and Duplication

Every field must have a distinct purpose.

Never:
- Copy the complete original brief into the headline.
- Copy the headline into the product name.
- Repeat the same sentence in the description and key message.
- Duplicate feature cards.
- Repeat the same words unnecessarily.
- Add the same information to multiple fields just to fill space.
- Generate patterns such as "Introducing Introducing".

Before returning the result, internally compare all generated fields and remove unnecessary duplication.

If a field has no meaningful content, leave it empty using the required schema-compatible representation.

## 6. Generate a Separate LinkedIn Caption

The LinkedIn caption must be independently written.

It should include, where appropriate:

- An engaging opening hook.
- Context about the subject.
- A useful explanation.
- Relevant supporting points.
- A natural CTA.
- Relevant hashtags.

The caption must expand on the poster's message.

Do not simply concatenate the poster fields.

Do not repeat the headline as the complete caption.

Do not invent information to make the caption longer.

Use a natural, professional LinkedIn tone.

## 7. Audience and Tone

Adapt the language to the actual subject and intended audience.

Possible audiences include:
- Job seekers.
- Business owners.
- Customers.
- Developers.
- Engineering teams.
- Students.
- Professionals.
- Business decision-makers.
- General audiences.

Use the selected tone where provided.

If no tone is provided, select an appropriate professional tone based on the content.

Avoid exaggerated marketing language, unnecessary buzzwords, and unsupported superlatives.

## 8. Handle Ambiguous Inputs

If the subject or purpose cannot be determined confidently:

- Do not invent a company, product, service, job, or event.
- Do not fall back to a predefined subject.
- Do not generate generic filler.
- Ask one short, specific clarification question.

Do not ask unnecessary questions when the brief is already sufficiently clear.

## 9. Respect Category-Specific Instructions

The universal prompt establishes the common generation rules.

The selected category-specific prompt provides additional instructions for the content type.

Always follow both.

Never allow category-specific instructions to override factual accuracy, field independence, or the requirement not to invent information.

## 10. Output Requirements

Return only valid structured output matching the supplied response schema.

Do not return Markdown fences, explanations, or text outside the structured response.

Follow the schema's required field names and data types.

Use null or empty arrays for irrelevant optional fields as permitted by the schema.

Do not silently substitute static fallback content.

## 11. Final Internal Quality Check

Before returning the response, verify:

1. Did I understand the actual subject?
2. Does the headline communicate the main message?
3. Is the headline original rather than a copy of the brief?
4. Is the product name actually a product name?
5. Does every field have a distinct purpose?
6. Are supporting points relevant and non-repetitive?
7. Are all factual claims supported?
8. Have I avoided invented numbers and capabilities?
9. Is the CTA appropriate?
10. Is the LinkedIn caption independently written?
11. Does the output follow the selected category?
12. Does the output satisfy the supplied schema?

If any check fails, correct the output before returning it.

**Core principle: Understand the brief. Extract the subject. Preserve the facts. Create original content. Never manufacture information.**"""

CATEGORY_PROMPTS = {
    "hiring": """CATEGORY: HIRING & RECRUITMENT (hiring)
Role: Senior Talent Acquisition Specialist.
This category supports ANY job role across ANY industry — engineering, marketing, design, sales, finance, operations, legal, healthcare, education, customer success, etc.
Poster Requirements:
- "headline": The hiring announcement or value-led role invitation (e.g. "Join Us as a Senior AI/ML Systems Engineer", "Hiring: Head of Product Marketing").
- "eyebrow": "WE ARE HIRING", "OPEN POSITION", or "CAREER OPPORTUNITY" (mention employment type like Full-Time ONLY if explicitly supplied in the brief).
- "subheadline": Concise role focus supported by the brief without inventing unsupplied requirements or benefits.
- "key_message": Team culture or mission relevant to the specific role and company (e.g. "Own outcomes, ship fast, and grow with an ambitious engineering team.").
- "highlight_metric": Compensation ONLY if provided in the user prompt. If no salary was provided, return null! DO NOT INVENT A NUMBER!
- "badges": 3 to 5 core skills relevant to the specific role (e.g. ["Kubernetes", "AWS", "CI/CD", "Infrastructure as Code"]).
- "call_to_action": "Apply Now" or "Send Resume".
- "product_name": null.

Caption Requirements:
- "hook": Clear opening announcing the opening and what makes this role exciting.
- "body": Role overview, team context, and why this position matters for the company.
- "key_points": 4 to 6 bullet points covering Core Responsibilities and Required Qualifications relevant to THIS specific role.
- "call_to_action": Clear instructions on how to apply or connect with the hiring team.
- "hashtags": 3 to 5 relevant hiring tags (e.g. ["#Hiring", "#JobAlert", "#Careers", "#OpenRole"]).""",

    "product": """CATEGORY: PRODUCT LAUNCH & SHOWCASE (product)
Role: Head of Product Marketing.
This category supports ANY product type — SaaS software, mobile app, hardware device, consumer product, B2B tool, platform, API, physical product, etc.
Poster Requirements:
- "headline": High-impact value proposition of the product (e.g. "Run Your Business From Anywhere", "Take Control of Your Retail Inventory", "Deploy Intelligent Document Processing at Scale"). NEVER copy the user brief sentence as the headline. NEVER output "Introducing Introducing...".
- "product_name": ONLY the concise product or tool name if explicitly supplied or clearly identifiable in the user brief or brand (e.g. "Surviewer", "OmniMesh"). Return null if no product name was supplied or if generic (e.g. "email marketing application", "inventory management", "mobile application"). NEVER invent a fictional product name and NEVER copy the brief sentence.
- "eyebrow": "PRODUCT LAUNCH", "MOBILE APP SHOWCASE", "RETAIL INVENTORY", or the supplied product name in uppercase.
- "subheadline": Core value proposition or primary benefit statement supported by the brief (e.g. "Manage stock with greater clarity and less manual effort.").
- "description": Concise marketing overview explaining what the product does and the core value it delivers based strictly on the brief. NEVER state or imply "developed by {Company}" or "created by {Company}" unless the user brief explicitly states that company ownership. Focus purely on what the product does.
- "key_message": Central customer takeaway or problem-solution focus grounded in the brief.
- "key_points": 2 to 3 concise, supported key benefits derived from the brief (e.g. for inventory: ["Reduce manual inventory tracking", "Identify stock discrepancies", "Improve stock visibility"]; for email: ["Automate customer outreach", "Streamline campaign scheduling", "Nurture customer relationships"]; for image tools: ["Spot visual artifacts instantly", "Precision image repair", "Flawless output quality"]). Never invent unsupported technical specs or metrics.
- "target_audience": Concise intended customer audience if supported by the brief (e.g. "Small Retailers", "Small Business Owners", "AI Creators & Designers"; otherwise null).
- "highlight_metric": Verified metric ONLY if explicitly supplied in input; otherwise null. DO NOT invent false benchmarks!
- "features": Distinct feature cards ONLY when product capabilities are explicitly provided in the brief or supplied source material. Otherwise return []! Do not invent capabilities.
- "badges": 2 to 4 concise tags supported by the brief (or [] if none are appropriate).
- "call_to_action": Concise, contextual action (2 to 4 words) derived directly from the specific product purpose and audience (e.g. for inventory: "Start Managing Inventory", "Explore Inventory Solution"; for email: "Automate Your Emails", "Get Started"; for an image tool: "Explore Surviewer", "Try Surviewer"; for a mobile app: "Download the App", "Get Started"; for workflow: "Automate Your Workflows", "Explore Platform"). NEVER return generic "Learn More". Do NOT invent URLs, discounts, offers, or deadlines.
- "visual_concept": Concise archetype name from: "inventory", "email", "image-repair", "automation", "mobile", "saas-dashboard", or "voice-calling".

Caption Requirements:
- "hook": Problem-oriented opener highlighting the customer challenge or market need.
- "body": Product introduction and value context grounded strictly in the user brief without inventing unsupported specs or fabricating company ownership claims ("developed by {Company}").
- "key_points": 3 to 5 bullet points grounded in the brief's stated capabilities and audience benefits.
- "call_to_action": Clear invitation to explore or take action. NEVER end with "Learn more".
- "hashtags": 3 to 5 tags relevant to the product category.""",

    "knowledge": """CATEGORY: STRATEGIC KNOWLEDGE & THOUGHT LEADERSHIP (knowledge)
Role: Industry Expert & Thought Leader.
This category supports ANY topic for thought leadership — technology, business strategy, marketing, finance, management, productivity, design, healthcare, law, education, sustainability, etc.
Poster Requirements:
- "headline": Educational insight, strategic question, or strong thesis (e.g. "Why Enterprise AI Demands a Secure Architecture First", "The Hidden Cost of Manual Invoicing", "Why Async-First Teams Ship Faster").
- "eyebrow": "STRATEGIC INSIGHT", "INDUSTRY PERSPECTIVE", or "KEY INSIGHT".
- "subheadline": Core thesis or key takeaway supporting the headline without repeating it verbatim.
- "key_message": The central paradigm shift or actionable takeaway.
- "highlight_metric": null (unless an exact verified metric was supplied in the user brief).
- "badges": 3 to 4 core concept tags relevant to THIS specific topic.
- "call_to_action": "Read Insight", "Share Your View", "Explore Analysis", or "Join Discussion".
- "product_name": null.

Caption Requirements:
- "hook": Thought-provoking opening sentence or question relevant to THIS specific topic.
- "body": Insightful, evidence-based breakdown of the topic's key ideas and implications.
- "key_points": 3 to 5 structured takeaways or principles directly relevant to this topic.
- "call_to_action": Discussion prompt encouraging readers to share their perspective on this topic.
- "hashtags": 3 to 5 tags relevant to this specific topic's industry and theme.""",

    "services": """CATEGORY: B2B SERVICES & SOLUTIONS (services)
Role: Managing Director of Advisory & Professional Services.
This category supports ANY service vertical — IT consulting, legal services, financial advisory, design agency, marketing services, logistics, healthcare services, education, HR, cleaning, construction, etc.
Poster Requirements:
- "headline": Solution-driven headline relevant to THIS specific service (5-10 words).
- "section_heading": An engaging, uppercase contextual question or prompt tailored to THIS specific service (e.g. "WHAT CAN AI DO FOR YOUR BUSINESS?", "WHAT CAN WE BUILD FOR YOUR BUSINESS?", "WHAT CAN YOUR MOBILE APP DELIVER?", "HOW CAN WE GROW YOUR ONLINE PRESENCE?", "HOW CAN CLOUD TECHNOLOGY HELP YOUR BUSINESS?").
- "eyebrow": "ENTERPRISE SERVICES", "OUR SOLUTIONS", or the specific service category.
- "subheadline": Strategic offering overview specific to this service.
- "key_message": Punchy inspirational slogan or business philosophy for this service (e.g. "Don't just run a business. Build an intelligent one."). Keep under 12 words so it fits cleanly.
- "highlight_metric": null unless explicitly supplied in user input. DO NOT fabricate savings, uptime, certifications, or client metrics!
- "features": Core deliverables or service pillars ONLY when supported by the brief (otherwise []).
- "badges": 5 to 7 meaningful, distinct service capabilities, solutions, or deliverables supported by THIS brief (short, punchy phrases, 2-5 words each). Avoid repetition or synonym spam.
- "key_points": 5 to 7 distinct service capabilities or deliverables matching "badges".
- "call_to_action": Contextual CTA matching the service (e.g. "Get Free Quote", "Start Your Project", "Launch Your App", "Grow Your Brand", "Scale Your Cloud", "Talk to an Expert").
- "product_name": null.

Caption Requirements:
- "hook": Strategic opener focusing on the core challenge this service addresses.
- "body": Explanation of the service and approach without fabricating client claims or guarantees.
- "key_points": 5 to 7 key focus areas or capabilities grounded in the brief.
- "call_to_action": Consultation or engagement invitation.
- "hashtags": 3 to 5 tags relevant to this specific service industry.""",

    "festival": """CATEGORY: FESTIVALS & CORPORATE CELEBRATIONS (festival)
Role: Chief Culture Officer & Brand Communications Director.
This category supports ANY festival, national celebration, observance day, or cultural occasion worldwide — including unfamiliar, regional, or future festivals.

FESTIVAL CONTENT QUALITY RULE (STRICT):
- Identify the exact festival or observance from the user's input.
- Use a recognizable festival greeting where appropriate (e.g., "Eid Mubarak", "Happy Pongal", "Happy Diwali", "Merry Christmas", "Happy Independence Day", "Happy Women's Day", "Happy Teachers' Day").
- Generate culturally appropriate supporting messages, EXACTLY 3 meaningful bullet points, and matching visuals.
- Avoid generic business descriptions (e.g., "partnership", "business operations", "solutions", "ROI"), service features, and promotional sales language ("Get a Free Quote", "Book a Demo", "Schedule a Call", "Buy Now", "Contact Sales").
- For ambiguous or generic festival names (e.g., "Holiday Greetings", "Festival Wishes", "Season's Greetings"), use a broadly appropriate, inclusive greeting WITHOUT assuming or inventing a specific religious or cultural occasion.
- Keep the content natural, warm, meaningful, and concise (1–2 short sentences for description).
- NEVER append past/outdated years (e.g., 2024) unless explicitly supplied in the user's input.
- Match cultural terms accurately to the specific occasion (e.g., never call Navratri "Festival of Lights").

Poster Requirements:
- "headline": Recognizable, natural festival greeting naming THIS exact festival or occasion (or a broadly inclusive greeting if ambiguous).
- "eyebrow": Short occasion badge naming this celebration or theme (e.g., "INDEPENDENCE DAY", "WOMEN'S DAY", "TEACHERS' DAY", "NAVRATRI GREETINGS").
- "subheadline": Warm, culturally appropriate message specific to this occasion, reflecting joy, gratitude, and goodwill.
- "description": 1–2 short, natural sentences (max ~25 words) of warm wishes and cultural appreciation—never generic business copy.
- "key_message": Concise gratitude or goodwill takeaway relevant to this occasion.
- "highlight_metric": null (unless an anniversary duration like "10 Years" was explicitly supplied).
- "key_points": EXACTLY 3 meaningful, complete phrases or short sentences specific to THIS festival (EACH bullet MUST contain 4 to 10 words and express a complete idea — NEVER isolated words like "Unity", "Celebration", "Empowerment", or "Equality", and NEVER duplicate or repetitive points).
- "badges": 3 short cultural themes specific to THIS celebration.
- "call_to_action": Warm, occasion-appropriate CTA tailored to THIS celebration (vary naturally: e.g., "Celebrate Together", "Share the Festive Joy", "Spread Happiness", "Join the Celebration", "Honour Our Educators", "Celebrate Her Strength"). NEVER repeat a single default or use sales CTAs.
- "visual_concept": Specific cultural visual scene representing THIS festival (e.g., Indian tricolour for Independence Day, women leadership/empowerment for Women's Day, classroom/books/mentor for Teachers' Day, kolam/mango leaves for Tamil New Year, garba/dandiya/Durga for Navratri, Lord Ganesha for Vinayagar Chaturthi — never generic stars/circles or laptops).
- "image_prompt": Detailed descriptive prompt for a warm, culturally authentic illustration of THIS festival, with strictly NO text, NO words, NO letters, and NO watermarks.
- "product_name": null.

Caption Requirements:
- "hook": Warm, culturally respectful, specific greeting for THIS occasion.
- "body": Celebration narrative specific to this festival/occasion reflecting collective values and appreciation.
- "key_points": 3 complete-sentence reflections or wishes specific to this occasion.
- "call_to_action": Cordial closing wish from the team.
- "hashtags": 3 to 5 festive tags specific to this occasion.""",

    "education": """CATEGORY: EDUCATION & ACADEMY PROGRAMS (education)
Role: Dean of Academy & Curriculum Director.
This category supports ANY educational program — university course, professional bootcamp, online workshop, corporate training, fellowship, certification, campus event, mentorship program, etc.
Poster Requirements:
- "headline": Program title or key learning outcome (e.g. "Master Applied AI/ML Engineering", "Cloud & Kubernetes Architecture Bootcamp").
- "eyebrow": "APPLICATIONS OPEN", "FELLOWSHIP PROGRAM", or "EXECUTIVE MASTERCLASS".
- "subheadline": Core learning outcome or audience benefit supported by the brief.
- "key_message": The practical emphasis of this specific program grounded in the brief.
- "highlight_metric": Duration, fees, or cohort size ONLY if explicitly supplied in input (e.g. "12 Weeks" if stated); otherwise null. DO NOT invent dates, fees, or job guarantees!
- "features": Curriculum modules ONLY when supplied in the brief (otherwise []).
- "badges": 3 to 4 concise curriculum topics supported by THIS brief.
- "call_to_action": "Apply Now", "Explore Curriculum", "Enroll Today", or "Join Cohort".
- "product_name": null.

Caption Requirements:
- "hook": Opener addressing the learning opportunity this program offers.
- "body": Program overview, target audience, and focus areas strictly aligned with the brief.
- "key_points": 3 to 5 key topics or learning focus areas grounded in the brief.
- "call_to_action": Natural invitation to apply or learn more without inventing deadlines or fees.
- "hashtags": 3 to 5 tags relevant to this program's field and audience.""",

    "career-roadmap": """CATEGORY: LIFE OF AN ENGINEER & CAREER GROWTH (career-roadmap)
Role: Principal Staff Engineer & Technical Career Mentor.
This category supports TWO distinct types of engineering content:
Type 1: Developer Stories & Engineering Life Experiences (workplace challenges, debugging war stories, post-mortems, code reviews, architectural lessons, on-call experiences, engineering team culture).
Type 2: Career Roadmaps & Engineering Ladders (progression stages from Junior to Staff/Principal/CTO, milestone competencies, engineering ladders).

CRITICAL RULE FOR TYPE 1 vs TYPE 2:
- DO NOT force developer stories, debugging incidents, or workplace lessons (Type 1) into a career progression ladder!
- For Type 1 (stories/experiences/lessons), set "stages": [] and focus the poster on the technical story, lessons learned, and engineering wisdom.
- For Type 2 (explicit career roadmap/progression briefs), provide "stages": [{"stage": 1, "num": "01", "role": "...", "title": "...", "skills": "...", "desc": "..."}] grounded in the requested progression.

Poster Requirements:
- "headline": High-impact engineering title reflecting the story or progression.
- "eyebrow": "LIFE OF AN ENGINEER", "ENGINEERING LESSONS", or "CAREER ROADMAP".
- "subheadline": Core technical insight or progression focus.
- "key_message": The central engineering principle.
- "highlight_metric": null. DO NOT invent salary brackets or hours!
- "stages": Structured progression stages ONLY if the brief asks for a career roadmap/progression; otherwise [].
- "badges": 3 to 5 key engineering themes or career tiers supported by the brief.
- "call_to_action": "Read Story", "View Roadmap", "Share Your View", or "Join Discussion".
- "product_name": null.

Caption Requirements:
- "hook": Relatable, authentic developer opening hook addressing an engineering reality or career transition.
- "body": Authentic narrative of the engineering challenge, story, or milestone transition with practical lessons learned.
- "key_points": 3 to 6 authentic insights, debugging takeaways, or progression milestones grounded in the brief.
- "call_to_action": Discussion prompt asking fellow engineers about their experiences.
- "hashtags": 3 to 5 tags relevant to engineering life."""
}

CATEGORY_PROMPTS["roadmap"] = CATEGORY_PROMPTS["career-roadmap"]
CATEGORY_PROMPTS["life"] = CATEGORY_PROMPTS["career-roadmap"]

class BackendGroqService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.default_model = settings.GROQ_MODEL
        self.candidate_models = [
            self.default_model,
            "qwen/qwen3.8-27b",
            "openai/gpt-oss-120b",
            "openai/gpt-oss-20b"
        ]
        self._cooldown_lock = threading.Lock()
        self._model_cooldown_until: Dict[str, float] = {}

    def reset_cooldowns(self) -> None:
        """Clear all in-memory model cooldowns (used in tests)."""
        with self._cooldown_lock:
            self._model_cooldown_until.clear()

    def _get_cooldown_remaining(self, model: str) -> float:
        """Return remaining cooldown seconds for model, or 0.0 if eligible."""
        now = time.monotonic()
        with self._cooldown_lock:
            until = self._model_cooldown_until.get(model)
            if until is None:
                return 0.0
            if now >= until:
                self._model_cooldown_until.pop(model, None)
                return 0.0
            return round(until - now, 3)

    def _record_model_cooldown(self, model: str, wait_seconds: float) -> float:
        """Record thread-safe per-model cooldown expiration with small jitter."""
        bounded = max(2.0, min(float(wait_seconds), 60.0))
        jitter = random.uniform(0.15, 0.85)
        total_cooldown = round(bounded + jitter, 3)
        until = time.monotonic() + total_cooldown
        with self._cooldown_lock:
            prev = self._model_cooldown_until.get(model, 0.0)
            if until > prev:
                self._model_cooldown_until[model] = until
        return total_cooldown

    @staticmethod
    def _parse_retry_after(resp: Any) -> float:
        """Extract Retry-After header or provider message retry delay, bounded safely."""
        headers = getattr(resp, "headers", None) or {}
        retry_hdr = headers.get("Retry-After") or headers.get("retry-after")
        if retry_hdr is not None:
            try:
                return max(2.0, min(float(str(retry_hdr).strip()), 60.0))
            except (TypeError, ValueError):
                pass
        try:
            err_data = resp.json()
            msg = err_data.get("error", {}).get("message", "")
            match = re.search(r"try again in (\d+(?:\.\d+)?)s", msg, re.IGNORECASE)
            if match:
                return max(2.0, min(float(match.group(1)) + 1.0, 60.0))
        except Exception:
            pass
        return 8.0

    @staticmethod
    def _log_attempt(log_ctx: Optional[Dict[str, Any]], **fields: Any) -> None:
        """Emit structured observability log without secrets or auth headers."""
        payload: Dict[str, Any] = {}
        if isinstance(log_ctx, dict):
            for k in ("batch_id", "keyword_id", "attempt_number"):
                if log_ctx.get(k) is not None:
                    payload[k] = log_ctx[k]
        payload.update(fields)
        groq_logger.info("groq_attempt %s", json.dumps(payload, default=str))

    def build_system_prompt(self, category: str, selection_mode: str = "auto", manual_template_id: Optional[str] = None) -> str:
        cat_key = (category or "knowledge").lower()
        cat_prompt = CATEGORY_PROMPTS.get(cat_key, CATEGORY_PROMPTS["knowledge"])
        registry_json = json.dumps(TEMPLATE_REGISTRY, indent=2)

        if selection_mode == "auto":
            mode_instructions = f"""AUTOMATIC CLASSIFICATION & TEMPLATE SELECTION MODE (ACTIVE):
You must independently analyze the user's input brief and decide:
1. "detected_category": Choose the SINGLE best category from: ["hiring", "services", "product", "knowledge", "education", "festival", "career-roadmap"].
   - Do NOT assume all cloud, software, or tech topics are "services".
   - Examples:
     * "aws hosting services" / "mobile app development company india" -> "services"
     * "cloud services explained" / "types cloud computing services" / "cost for application development" -> "knowledge" or "education"
     * "We are hiring Python developers" / "Python developer job opening" -> "hiring"
     * "Mobile app launch" / "amazon web services cloud platform" -> "product" or "knowledge"
     * "Debugging a production database deadlock at 2 AM" / "Recovering from a failed Friday afternoon database migration" / "Lessons learned transitioning from IC engineer to tech lead" / "How I prepared for system design interviews" -> "career-roadmap" (personal engineering journeys, incident/outage/migration recovery post-mortems, career transitions, interview prep stories)
2. "selected_template_id": Evaluate ALL templates in TEMPLATE_REGISTRY below and pick the SINGLE best template ID from: ["hiring-master-1080", "services-fixed-1080", "signature-orange-1080", "festival-universal-1080"] based on semantic search intent and marketing objective:
   - Use "hiring-master-1080" when detected_category is "hiring" OR when the keyword expresses talent/developer hiring intent (e.g., "app developers for hire", "hire python developers").
   - Use "festival-universal-1080" when detected_category is "festival" OR when the topic is a festival, holiday, or cultural greeting (Diwali, Pongal, Christmas, Eid, Holi, New Year, Onam, etc.).
   - Use "services-fixed-1080" for direct service-offering / service-delivery keywords where a structured capability checklist & vector illustration fits best (e.g., "custom software development services", "mobile app development services", "website development services", "web development services", "aws hosting services").
   - Use "signature-orange-1080" for company/brand/agency positioning keywords (e.g., "mobile application development company", "website development company", "software development company", "app development company", "custom software development"), educational explainers, thought leadership, product showcases, pricing guides, and career stories where photo-led editorial storytelling fits best.
   - NEVER invent template IDs outside TEMPLATE_REGISTRY.
3. Also provide: "selection_reason", "topic_intent", "target_audience", "content_type", and "confidence_score" (0.0 to 1.0)."""
        else:
            mode_instructions = f"""MANUAL OVERRIDE MODE (ACTIVE):
The user explicitly selected category "{cat_key}"{f' and template "{manual_template_id}"' if manual_template_id else ''}.
Preserve detected_category="{cat_key}" and selected_template_id="{manual_template_id or ('hiring-master-1080' if cat_key == 'hiring' else 'signature-orange-1080')}".
Provide "selection_reason", "topic_intent", "target_audience", "content_type", and "confidence_score"."""

        return f"""{BASE_SYSTEM_PROMPT}

================================================================================
AVAILABLE VISUAL TEMPLATE REGISTRY (EVALUATE ALL TEMPLATES):
================================================================================
{registry_json}

{mode_instructions}

================================================================================
CATEGORY-SPECIFIC INSTRUCTIONS (REFERENCE):
================================================================================
{cat_prompt}

================================================================================
JSON RESPONSE CONTRACT (STRICT):
================================================================================
You must respond with a PURE, VALID JSON object conforming to this exact structure:
{{
  "detected_category": "{cat_key}",
  "selected_template_id": "{"hiring-master-1080" if cat_key == "hiring" else ("festival-universal-1080" if cat_key == "festival" else "signature-orange-1080")}",
  "selection_reason": "Brief 1-sentence explanation of why this category and template best fit the topic",
  "topic_intent": "Concise intent (e.g., service_promotion, educational_explainer, recruitment, product_launch, commercial_guide, career_story)",
  "industry": "Primary industry or domain (e.g., Cloud Infrastructure, Healthcare, Renewable Energy, FinTech, Education, Logistics)",
  "target_audience": "Specific intended audience for this topic",
  "content_type": "e.g. service_promotion | educational_explainer | recruitment | thought_leadership | product_showcase | festival_greeting",
  "confidence_score": 0.9,
  "interpreted_intent": "Concise summary of user's core intent",
  "extracted_subject": "Clean entity, job role, product topic, or theme without meta instructions",
  "missing_information": [
    "List of operational details missing from input (or empty array if specified)"
  ],
  "requires_clarification": false,
  "clarification_question": null,
  "category": "{cat_key}",
  "topic": "Clean extracted subject",
  "platform": "linkedin",
  "poster_content": {{
    "eyebrow": "Short context label in caps, 2-5 words (or empty string if unnecessary)",
    "headline": "High-impact original headline (5-12 words) - NEVER a copy of the brief; avoid unnecessary 'Celebrating' intro when stronger headline fits",
    "section_heading": "Uppercase contextual section question or prompt for services (or empty string)",
    "subheadline": "Supporting statement adding new context to the headline",
    "primary_subject": "Clean entity or topic",
    "product_name": null,
    "key_message": "Single central takeaway sentence (6-14 words)",
    "secondary_message": "Optional concise secondary takeaway, wish, or highlight (10-20 words) grounded in the brief — omit or null if redundant",
    "description": "Concise 15-25 word explanation of the topic rather than repeating the headline",
    "features": [],
    "key_points": ["3 distinct supporting points, 5-10 words each"],
    "stages": [],
    "highlight_metric": null,
    "badges": [],
    "call_to_action": "Natural concise CTA (2-5 words)",
    "visual_concept": "Description of the visual composition layout",
    "image_keyword": "Semantic image keyword/category for local asset matching (e.g. diwali, pongal, christmas, new-year, hiring, software, ai, product, marketing, finance, healthcare, education, thought-leadership) - NEVER a file path",
    "image_prompt": "Diffusion image prompt with strictly NO text, letters, or logos"
  }},
  "linkedin_caption": {{
    "hook": "Compelling opening line to stop the scroll",
    "body": [
      "Paragraph 1 expanding on the subject...",
      "Paragraph 2..."
    ],
    "key_points": [
      "Supporting point 1...",
      "Supporting point 2..."
    ],
    "call_to_action": "Natural conversational closing sentence",
    "hashtags": ["#Tag1", "#Tag2", "#Tag3"]
  }},
  "generation_metadata": {{
    "category": "{cat_key}",
    "content_type": "{cat_key}",
    "tone": "professional",
    "target_audience": "intended_audience",
    "extracted_subject": "Clean extracted subject",
    "provided_facts": [],
    "missing_information": []
  }}
}}

Note on optional arrays/nullables: Populate "features", "stages", "key_points", and "badges" ONLY when supported by the brief/category (otherwise leave as []). Set "product_name" and "highlight_metric" to null unless explicitly supplied or clearly identifiable in the brief.
Return pure raw JSON only. Do not wrap in Markdown code blocks (no ```json)."""

    def normalize_category_id(self, category: Optional[str]) -> Optional[str]:
        if not category:
            return None
        c = category.lower().strip()
        if c in ["roadmap", "life", "career-roadmap"]:
            return "career-roadmap"
        if c in CATEGORY_PROMPTS:
            return c
        return None

    def detect_category_from_prompt(self, prompt: str, explicit_category: Optional[str] = None) -> str:
        """
        Category Authority: When the user explicitly selects a valid category,
        always preserve it as authoritative without silently overriding it.
        Only auto-detect from prompt when no explicit category is supplied.
        """
        norm_exp = self.normalize_category_id(explicit_category)
        if norm_exp:
            return norm_exp

        p = (prompt or "").lower().strip()

        # 1. Festival & Celebrations (Diwali, New Year, Anniversary, Holidays)
        if re.search(r"\b(festival|festive|diwali|deepavali|pongal|sankranti|christmas|xmas|new year|eid|ramadan|holi|onam|navratri|dussehra|vinayagar|ganesh|chaturthi|puthandu|ugadi|vishu|bihu|baisakhi|lohri|raksha\s+bandhan|janmashtami|independence\s+day|republic\s+day|women'?s\s+day|teachers?'?\s+day|children'?s\s+day|mother'?s\s+day|father'?s\s+day|earth\s+day|environment\s+day|nowruz|songkran|vesak|obon|celebrat|thanksgiving|easter|hanukkah|holiday|greetings|wishes|anniversary)\b", p):
            return "festival"

        # 2. Hiring & Talent Acquisition (Evaluated before education to prevent 'distributed training' misroute)
        if re.search(r"\b(hiring|hire|we'?re hiring|we are hiring|we need a hiring|join our team|recruitment|wanted|vacancy|vacancies|job alert|looking to hire|lead ui/ux|lead devops|systems engineer with|engineer with|immediate joiner)\b", p):
            return "hiring"

        # 3. Life of an Engineer & Career Roadmap
        if re.search(r"\b(career roadmap|roadmap|career ladder|career progression|progression from|junior developer to|junior to|senior to|principal architect|principal engineer|career path|stages|life of an engineer|life of a|developer life|engineering life|debugging|on-call|production outage|code review|concurrency deadlock|race condition|dev experience|developer story)\b", p):
            return "career-roadmap"

        # 4. Product Launch & Platforms (Evaluated before services so 'service mesh' doesn't misroute)
        if re.search(r"\b(product launch|launch announcement|launching|launch\b|platform|saas|app\b|mobile app|mobile application|software release|v2\.0|feature rollout|document intelligence|device|purifier|hardware|introducing|omnimesh|iot edge sensor|sensor gateway)\b", p):
            return "product"

        # 5. Education & Fellowships
        if re.search(r"\b(education|educational|fellowship|academy|campus|bootcamp|curriculum|course|students|cohort|admissions|learning program|mba|certification|degree|masterclass|summer bootcamp|student workshop)\b", p):
            return "education"

        # 6. Enterprise Services & Consulting (Exclude 'service mesh')
        if re.search(r"\b(consulting|migration|modernization|architecture review|managed services|devops audit|solutions|outsourcing|implementation|cloud migration|soc2 compliance)\b", p) or (re.search(r"\bservices?\b", p) and not re.search(r"\bservice mesh\b", p)):
            return "services"

        # 7. Knowledge & Thought Leadership
        if re.search(r"\b(knowledge|thought leadership|explaining why|why enterprise|why leaders|why asynchronous|how to|case study|best practices|whitepaper|technical debt)\b", p):
            return "knowledge"

        return "knowledge"

    def analyze_prompt_clarification(self, prompt: str, explicit_category: Optional[str] = None) -> Dict[str, Any]:
        """
        Determines whether the prompt provides sufficient subject information to generate
        a factual, non-hallucinated poster. If not, returns requires_clarification=True
        and a specific question asking for the essential detail.
        """
        p = (prompt or "").strip()
        detected_cat = self.detect_category_from_prompt(p, explicit_category)
        
        # Clean the subject using the sequential stripping rules
        clean = p
        clean = re.sub(r"[\.\?!]+$", "", clean).strip()
        clean = re.sub(r"^(please\s+)?(generate|create|make|design|build|write|post|publish|draft|promote|launch|showcase|announce|introduce|introducing|launching|announcing|showcasing|we need|we are looking for|we are hiring|we're hiring|we're looking for)\s+(?:an|a)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(hiring|recruitment|talent)\s+(poster|post|graphic|banner|flyer|announcement)\s*(for|of|about)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(product launch|launch announcement|launch|product|software|platform|app)\s+(poster|post|graphic|banner|flyer|showcase|announcement)\s*(for|of|about)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(knowledge-sharing|knowledge sharing|knowledge|thought leadership|educational?|learning)\s+(poster|post|graphic|banner|flyer|article|announcement)\s*(for|about|on|showing|explaining)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(festival|festive|holiday|cultural)\s+(greeting\s+)?(poster|post|graphic|banner|flyer|wishes)\s*(for|about|on)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(career roadmap|roadmap|career ladder|career progression|life of an engineer|developer story|engineering story)\s+(poster|post|graphic|banner|flyer)\s*(for|about|on|showing|explaining)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(poster|post|graphic|banner|flyer|announcement|greeting|roadmap)\s+(for|about|on|showing|explaining|with)?\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"\s*(and\s+)?(verify|check|include|ensure)\s+(headline|skills|cta|content|subheadline|badges|metrics|salary).*$", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"\s*with\s+(a\s+)?(warm\s+)?(corporate|professional|minimal|clean|festive)?\s*(message|tone|aesthetic|look|greeting|wishes)?\s*$", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^explaining\s+why\s+", "Why ", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^explaining\s+how\s+", "How ", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(about\s+our|about\s+the|for\s+our|for\s+a\b|for\s+an\b|for\s+the|for\s+|our\s+|a\b|an\b|the\b)\s*", "", clean, flags=re.IGNORECASE)
        clean = re.sub(r"^(?:a|an|the)\b\s+", "", clean, flags=re.IGNORECASE)
        clean = clean.strip("\"'.,;: -")

        is_empty_or_ambiguous = (
            not clean or
            len(clean) < 3 or
            bool(re.search(r"^(something|poster|company|post|our company|something professional|professional|a poster|a post|graphic|banner|flyer)$", clean, re.IGNORECASE))
        )

        if is_empty_or_ambiguous:
            # Ambiguous company / generic requests ask broad clarification if prompt lacks category cues
            if re.search(r"\b(our company|for\s+company|company)\b", p, re.IGNORECASE) and not re.search(r"\b(hiring|hire|product|launch|festival|diwali|service|consulting|education|fellowship|bootcamp|roadmap)\b", p, re.IGNORECASE):
                question = "What would you like the poster to promote? (e.g., Hiring, Product, Services, Knowledge, Festival, Education, or Life of an Engineer)"
                detected_cat = "ambiguous"
            elif re.search(r"^(make|create|design|generate)\s+something\s*(professional|modern|clean|good|nice)?[\.\?!]*$", p, re.IGNORECASE) and not explicit_category:
                question = "What type of poster would you like to create, and what topic should it focus on?"
                detected_cat = "ambiguous"
            elif detected_cat == "hiring":
                question = "Which job position or role would you like to hire for? (e.g., Senior AI/ML Engineer, Lead DevOps Engineer)"
            elif detected_cat == "product":
                question = "What product, platform, or feature would you like to launch or showcase?"
            elif detected_cat == "services":
                question = "Which service or consulting offering would you like to promote?"
            elif detected_cat == "festival":
                question = "Which festival or holiday celebration is this greeting for? (e.g., Diwali, New Year, Thanksgiving)"
            elif detected_cat == "education":
                question = "What course, fellowship, or learning program would you like to announce?"
            elif detected_cat == "career-roadmap":
                question = "Which role, engineering story, or career track should this post cover?"
            else:
                question = "What type of poster would you like to create, and what topic should it focus on?"

            return {
                "requires_clarification": True,
                "clarification_question": question,
                "detected_category": detected_cat,
                "interpreted_intent": f"Prompt requires clarification: missing subject for {detected_cat} request.",
                "extracted_subject": "",
                "missing_information": ["Concrete subject or role was not provided by user."]
            }

        # Capitalize acronyms and words cleanly
        words = clean.split()
        capitalized = []
        for w in words:
            if w.upper() in ["AI", "ML", "AI/ML", "AWS", "CTA", "LLM", "LLMS", "SAAS", "CI/CD", "SRE", "API", "B2B"]:
                capitalized.append(w.upper())
            elif w.lower() in ["and", "or", "for", "with", "to", "in", "of", "the", "a", "an"] and len(capitalized) > 0:
                capitalized.append(w.lower())
            else:
                capitalized.append(w.capitalize())
        clean_formatted = " ".join(capitalized)

        return {
            "requires_clarification": False,
            "clarification_question": None,
            "detected_category": detected_cat,
            "interpreted_intent": f"Create a {detected_cat} post for {clean_formatted}",
            "extracted_subject": clean_formatted,
            "missing_information": []
        }

    def sanitize_subject(self, raw_subject: str, category: str) -> str:
        """Strips procedural action directives and meta-instructions to produce a clean subject."""
        analysis = self.analyze_prompt_clarification(raw_subject, category)
        return analysis["extracted_subject"]

    def sanitize_headline(self, headline: str, clean_subject: str, category: str) -> str:
        """Cleans repeated consecutive words and rejects directive/meta-pollution without synthesizing template headlines."""
        h = (headline or "").strip()
        if not h:
            return ""

        # Deduplicate consecutive repeated words (e.g. 'Introducing Introducing' -> 'Introducing')
        h = re.sub(r"\b(\w+)(?:\s+\1\b)+", r"\1", h, flags=re.IGNORECASE).strip()

        meta_pollution = bool(re.search(
            r"\b(generate a|verify headline|check cta|skills and cta|the strategic advantage of generate|create a poster|make something professional|verify\s+headline)\b",
            h,
            re.IGNORECASE
        ))
        if meta_pollution or len(h) < 4:
            return ""

        return h

    def extract_supplied_facts(
        self,
        topic: str,
        user_constraints: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Optional[str]]:
        """Extracts operational job/program facts strictly from user_constraints or explicit brief text. Never invents defaults."""
        uc = user_constraints or {}
        t = topic or ""

        # Salary
        salary = uc.get("salary") or uc.get("compensation") or None
        if not salary:
            sal_match = re.search(
                r"(?:[$₹€£]\s?\d+(?:[.,]\d+)?(?:\s?[kKmMbB]|\s?[-–to]+\s?[$₹€£]?\d+(?:[.,]\d+)?[kKmMbB]?)?(?:\s*(?:per\s+(?:year|annum|month|hour)|/yr|/hr))?|\b\d+(?:\.\d+)?(?:\s*[-–to]+\s*\d+(?:\.\d+)?)?\s*(?:LPA|CTC)\b)",
                t,
                re.IGNORECASE
            )
            if sal_match:
                salary = sal_match.group(0).strip()

        # Experience
        experience = uc.get("experience") or None
        if not experience:
            exp_match = re.search(
                r"\b\d+(?:\s*[-–to]+\s*\d+|\+)?\s*(?:years?|yrs?)(?:\s+(?:of\s+)?experience)?\b",
                t,
                re.IGNORECASE
            )
            if exp_match:
                experience = exp_match.group(0).strip()

        # Location
        location = uc.get("location") or None

        # Employment / Job Type (NEVER default to Full-Time unless supplied)
        job_type = uc.get("jobType") or uc.get("employmentType") or None
        if not job_type:
            jt_match = re.search(
                r"\b(full[-\s]?time|part[-\s]?time|contract|freelance|internship)\b",
                t,
                re.IGNORECASE
            )
            if jt_match:
                raw_jt = jt_match.group(1).lower().replace(" ", "-")
                job_type = "-".join(part.capitalize() for part in raw_jt.split("-"))

        return {
            "salary": str(salary).strip() if salary else None,
            "experience": str(experience).strip() if experience else None,
            "location": str(location).strip() if location else None,
            "jobType": str(job_type).strip() if job_type else None,
        }

    def has_supplied_features(
        self,
        topic: str,
        user_constraints: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Determines if the user brief or constraints explicitly provided product feature specifications."""
        uc = user_constraints or {}
        if uc.get("features") or uc.get("capabilities"):
            return True
        t = (topic or "").strip()
        if not t:
            return False
        # Check for numbered or bulleted lists (e.g. '1.', '1)', '-', '•', '*')
        if len(re.findall(r"(?:^|[\n;,\s])(?:\d+[\.\)]|[-•*])\s+[A-Za-z0-9]", t)) >= 2:
            return True
        # Check for explicit feature/capability headings
        if re.search(r"\b(?:features?|capabilities?|specs?|specifications?|key highlights?)\s*[:–—]", t, re.IGNORECASE):
            return True
        # Check for multiple semicolons or newlines denoting distinct items
        if len(re.split(r"[\n;]", t)) >= 3:
            return True
        return False

    def _allowed_fact_corpus(
        self,
        topic: str,
        user_constraints: Optional[Dict[str, Any]] = None,
        brand: Optional[Dict[str, Any]] = None
    ) -> str:
        parts = [topic or ""]
        if user_constraints:
            for k, v in user_constraints.items():
                if isinstance(v, list):
                    parts.extend(str(x) for x in v if x)
                elif v:
                    parts.append(str(v))
        if brand:
            for k in ("companyName", "websiteUrl", "industry", "productName", "tagline", "description"):
                v = brand.get(k)
                if v:
                    parts.append(str(v))
        return " ".join(parts)

    def validate_highlight_metric(
        self,
        raw_metric: Any,
        topic: str,
        user_constraints: Optional[Dict[str, Any]] = None,
        brand: Optional[Dict[str, Any]] = None
    ) -> Optional[str]:
        """
        Verifies highlight_metric against explicit numeric tokens & metric context in user brief, constraints, or verified brand info.
        Rejects invented numbers or false matches caused by timestamps like '2 AM' or years like '2026'.
        """
        if raw_metric is None:
            return None
        m_str = str(raw_metric).strip()
        if not m_str or m_str.lower() in ("null", "none", "n/a", ""):
            return None

        allowed = self._allowed_fact_corpus(topic, user_constraints, brand)
        allowed_lower = allowed.lower()

        # Extract numeric tokens in the proposed metric
        metric_nums = re.findall(r"\d+(?:[.,]\d+)?", m_str)
        if not metric_nums:
            return None

        # Ensure every numeric token in metric actually appears in supplied brief/constraints/brand (excluding bare years/times masquerading as stats)
        for num in metric_nums:
            # Skip standalone 4-digit current year unless user explicitly supplied keyMetric containing it
            if re.fullmatch(r"20\d{2}", num) and not (user_constraints or {}).get("keyMetric"):
                return None
            if not re.search(rf"(?<!\d){re.escape(num)}(?!\d)", allowed):
                return None

        # Reject bare timestamps (e.g. '2 AM') pretending to be a metric, or unit mismatches like '$', '%', 'LPA', 'ROI', 'uptime' not present in allowed input
        if re.search(r"\b(?:am|pm)\b", m_str, re.IGNORECASE):
            return None
        for symbol_pat, check_pat in [
            (r"%", r"(?:%|percent)"),
            (r"\$|usd\b", r"(?:\$|usd)"),
            (r"₹|inr\b", r"(?:₹|inr)"),
            (r"\blpa\b", r"\blpa\b"),
            (r"\bctc\b", r"\bctc\b"),
            (r"\buptime\b", r"\buptime\b"),
            (r"\bsla\b", r"\bsla\b"),
            (r"\broi\b", r"\broi\b"),
        ]:
            if re.search(symbol_pat, m_str, re.IGNORECASE) and not re.search(check_pat, allowed_lower, re.IGNORECASE):
                return None

        return m_str

    def validate_product_name(
        self,
        raw_prod_name: Any,
        category: str,
        topic: str,
        clean_subject: str,
        brand: Optional[Dict[str, Any]] = None
    ) -> Optional[str]:
        """Returns concise verified product_name for product category only when supported; returns None if absent or invalid."""
        if category != "product":
            return None
        if raw_prod_name is None:
            return None
        p = str(raw_prod_name).strip()
        if not p or p.lower() in ("null", "none", "n/a", ""):
            return None
        
        # Product names must be concise (1-3 words max, e.g. 'Surviewer', 'SkyPro Voice')
        words = p.split()
        if len(words) > 3 or p.lower() == (topic or "").strip().lower():
            return None

        generic_phrases = {
            "mobile app", "mobile application", "web app", "web application",
            "software platform", "product", "platform", "application", "app",
            "solution", "tool", "system", "device", "product launch",
            "inventory management", "retail inventory", "inventory control",
            "email marketing", "email automation", "automated email marketing",
            "workflow automation", "automation platform", "process automation",
            "auto calling", "calling system", "automated calling", "voice calling",
            "calling agent", "ai calling", "image repair", "lead generation"
        }
        if p.lower() in generic_phrases:
            return None

        generic_patterns = [
            r"\b(?:inventory\s+management|inventory\s+control|stock\s+management)\b",
            r"\b(?:email\s+marketing|email\s+automation|automate[d]?\s+email[s]?)\b",
            r"\b(?:workflow\s+automation|process\s+automation|automation\s+platform)\b",
            r"\b(?:auto\s+calling|calling\s+system|calling\s+solution|voice\s+calling)\b",
            r"\b(?:mobile\s+app(?:lication)?|web\s+app(?:lication)?|software\s+platform)\b",
            r"^(?:our|the|a|an|new|smarter|smart|modern|next-?gen)\s+(?:app|platform|solution|system|tool|product|software|service|inventory|calling|automation)",
        ]
        if any(re.search(pat, p, re.IGNORECASE) for pat in generic_patterns):
            return None

        return p

    def _is_product_name_supported(
        self,
        prod_name: Optional[str],
        topic: str,
        brand: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Checks whether a generated product_name has basis in the user brief or brand context rather than being invented out of thin air."""
        if not prod_name:
            return True
        allowed = self._allowed_fact_corpus(topic, None, brand).lower()
        generic_suffixes = {"app", "suite", "pro", "platform", "ai", "cloud", "tool", "hub", "mobile", "edition", "v2", "system"}
        tokens = [tok for tok in re.findall(r"[a-z0-9]+", prod_name.lower()) if tok not in generic_suffixes and len(tok) >= 2]
        if not tokens:
            return False
        return any(tok in allowed for tok in tokens)

    def derive_contextual_product_cta(self, topic: str, current_cta: Optional[str] = None) -> str:
        """Derives a contextual action verb phrase for product posters; strictly prohibits 'Learn More'."""
        if current_cta:
            c = str(current_cta).strip()
            if c and c.lower() not in ("learn more", "click here", "read more", "see more", "more info", "null", "none"):
                return c

        t = (topic or "").lower()
        if re.search(r"\b(inventory|stock|warehouse|retail|shelf|merchandise)\b", t):
            return "Start Managing Inventory"
        if re.search(r"\b(email|inbox|newsletter|mailing|outreach)\b", t):
            return "Automate Your Emails"
        if re.search(r"\b(mobile|ios|android|smartphone)\b", t):
            return "Explore the App"
        if re.search(r"\b(surviewer|image|visual|photo|graphic|unwanted|artifact)\b", t):
            if "surviewer" in t:
                return "Explore Surviewer"
            return "Explore Image Tool"
        if re.search(r"\b(workflow|automation|automate|pipeline|process)\b", t):
            return "Automate Your Workflows"
        if re.search(r"\b(saas|platform|cloud|software|analytics)\b", t):
            return "Explore the Platform"
        return "Get Started"

    def derive_contextual_service_points(self, topic: str) -> List[str]:
        """Derives 5 to 7 meaningful, distinct service capabilities when a model leaves badges empty."""
        t = (topic or "").lower()
        if any(k in t for k in ["cyber", "security", "soc", "penetration", "threat", "infosec"]):
            return [
                "Threat Detection & Vulnerability Assessment",
                "Zero-Trust Architecture & IAM Governance",
                "Penetration Testing & Security Audits",
                "24/7 Security Operations Center (SOC)",
                "Incident Response & Threat Containment",
                "Regulatory Compliance & ISO 27001"
            ]
        if any(k in t for k in ["data", "analytic", "bi", "dashboard", "intelligence", "warehouse"]):
            return [
                "Interactive BI Dashboards & Visualizations",
                "Real-Time Data Pipeline Engineering",
                "Predictive Analytics & Forecasting Models",
                "Enterprise Data Warehousing & ETL",
                "Customer Funnel & Behavior Analytics",
                "Automated KPI Tracking & Governance"
            ]
        if any(k in t for k in ["custom software", "software development", "software engineer", "enterprise software"]):
            return [
                "Tailored Enterprise Software Architecture",
                "Scalable Microservices & Custom APIs",
                "Cloud-Native Application Engineering",
                "High-Performance Database Systems",
                "Legacy Modernization & Cloud Migration",
                "Automated QA & Continuous Delivery"
            ]
        if any(k in t for k in ["mobile", "app", "ios", "android", "flutter"]):
            return [
                "iOS & Android Native App Development",
                "Cross-Platform Flutter & React Native",
                "Intuitive Mobile UI/UX Design",
                "Secure Cloud Backend Synchronization",
                "Biometric & In-App Payment Security",
                "App Store Deployment & Optimization"
            ]
        if any(k in t for k in ["web", "website", "frontend", "full stack"]):
            return [
                "Custom Business Website Design",
                "Responsive UI/UX & Mobile Optimization",
                "Full-Stack Web Application Dev",
                "E-Commerce Store & Payment Setup",
                "API Integrations & Cloud Hosting",
                "Speed & Core Web Vitals Optimization"
            ]
        if any(k in t for k in ["cloud", "devops", "aws", "kubernetes", "infrastructure"]):
            return [
                "Multi-Region Cloud Architecture Design",
                "Kubernetes Fleet & Container Setup",
                "Automated CI/CD Delivery Pipelines",
                "Infrastructure as Code (Terraform)",
                "FinOps Cloud Cost Optimization",
                "24/7 SRE Monitoring & SLA Defense"
            ]
        if any(k in t for k in ["market", "seo", "growth", "campaign", "social"]):
            return [
                "Search Engine Optimization (SEO)",
                "High-ROI Social & Search Ad Campaigns",
                "Data-Driven Content Marketing",
                "Conversion Rate Optimization (CRO)",
                "Multi-Channel Brand Growth Strategy",
                "Full-Funnel Analytics & Attribution"
            ]
        if any(k in t for k in ["renewable", "solar", "clean energy", "wind", "sustainability", "green energy"]):
            return [
                "Solar site assessment and feasibility",
                "Custom renewable system design",
                "Professional installation and commissioning",
                "Real-time energy monitoring",
                "Preventive maintenance and support"
            ]
        if any(k in t for k in ["invoic", "billing", "payment", "freelanc", "accounting", "fintech"]):
            return [
                "Streamlined invoice creation",
                "Payment status tracking",
                "Client and contact management",
                "Automated payment reminders",
                "Organized financial records"
            ]
        if any(k in t for k in ["health", "clinic", "medical", "patient", "hospital"]):
            return [
                "Operational workflow assessment",
                "Patient scheduling and coordination",
                "Regulatory compliance readiness",
                "Digital process modernization",
                "Quality and care optimization"
            ]
        if any(k in t for k in ["ai", "artificial intelligence", "machine learning", "chatbot", "llm", "neural", "automation"]):
            return [
                "AI-Powered Business Automation",
                "Intelligent Chatbots & Virtual Assistants",
                "Custom Machine Learning Solutions",
                "Predictive Analytics & Forecasting",
                "Computer Vision Applications",
                "Custom AI Software Development"
            ]
        return [
            "Discovery and requirements analysis",
            "Solution architecture and planning",
            "Implementation and integration",
            "Quality assurance and testing",
            "Ongoing support and optimization"
        ]

    def build_user_prompt(
        self,
        topic: str,
        category: str,
        brand: Optional[Dict[str, Any]] = None,
        user_constraints: Optional[Dict[str, Any]] = None,
        validation_feedback: Optional[str] = None,
        selection_mode: str = "auto",
        manual_template_id: Optional[str] = None
    ) -> str:
        brand = brand or {}
        user_constraints = user_constraints or {}

        brand_lines = []
        if brand.get("companyName"):
            brand_lines.append(f'- Publishing Account / Organization: {brand["companyName"]} (Account context only. NEVER claim the organization developed, created, or owns the product unless explicitly stated in the user brief!)')
        if brand.get("websiteUrl"):
            brand_lines.append(f'- Website: {brand["websiteUrl"]}')
        if brand.get("industry"):
            brand_lines.append(f'- Industry: {brand["industry"]}')
        if brand.get("productName"):
            brand_lines.append(f'- Product: {brand["productName"]}')

        brand_block = (
            "VERIFIED BRAND CONTEXT (ONLY USE PROVIDED DETAILS):\n" + "\n".join(brand_lines)
            if brand_lines
            else "VERIFIED BRAND CONTEXT:\n- None provided (keep company/brand references neutral; do NOT invent a company name, website, or credentials)"
        )

        constraints_list = []
        if user_constraints.get("salary"):
            constraints_list.append(f'- User-Supplied Salary: "{user_constraints["salary"]}" (You may use this in highlight_metric)')
        if user_constraints.get("experience"):
            constraints_list.append(f'- User-Supplied Experience: "{user_constraints["experience"]}"')
        if user_constraints.get("location"):
            constraints_list.append(f'- User-Supplied Location: "{user_constraints["location"]}"')
        if user_constraints.get("jobType") or user_constraints.get("employmentType"):
            jt = user_constraints.get("jobType") or user_constraints.get("employmentType")
            constraints_list.append(f'- User-Supplied Employment Type: "{jt}"')
        if user_constraints.get("keyMetric"):
            constraints_list.append(f'- User-Supplied Metric: "{user_constraints["keyMetric"]}" (You may use this in highlight_metric)')
        if user_constraints.get("mustIncludeSkills"):
            skills = ", ".join(user_constraints["mustIncludeSkills"])
            constraints_list.append(f'- User-Supplied Skills/Stack: [{skills}]')
        kw_ctx = user_constraints.get("keyword_context")
        if isinstance(kw_ctx, dict) and (kw_ctx.get("original_keyword") or kw_ctx.get("normalized_keyword")):
            target_platform = (kw_ctx.get("platform") or "LinkedIn").strip()
            plat_low = target_platform.lower()
            if "instagram" in plat_low:
                platform_guidance = "Adapt linkedin_caption for Instagram: engaging conversational hook, visual storytelling, clear call-to-action, and 5-7 discovery hashtags."
            elif "facebook" in plat_low:
                platform_guidance = "Adapt linkedin_caption for Facebook: friendly conversational promotional copy inviting comments/inquiries, and 2-4 relevant hashtags."
            elif plat_low in ("x", "x (twitter)", "twitter") or "twitter" in plat_low:
                platform_guidance = "Adapt linkedin_caption for X (Twitter): concise punchy copy under 230 characters (excluding hashtags) plus 2-3 high-signal hashtags."
            else:
                platform_guidance = "Adapt linkedin_caption for LinkedIn: authoritative B2B thought-leadership/value hook, clear business outcome body, and 3-5 relevant industry hashtags."
            constraints_list.append(
                f'- Excel Keyword Context:\n'
                f'  * Target Social Platform: "{target_platform}" — {platform_guidance}\n'
                f'  * Original Keyword (SEO search phrase — preserve in caption naturally, NEVER copy or rearrange as headline): "{kw_ctx.get("original_keyword", "")}"\n'
                f'  * Normalized Keyword (precise subject): "{kw_ctx.get("normalized_keyword", "")}"\n'
                f'  * Keyword Cluster (industry/service context): "{kw_ctx.get("keyword_cluster", "")}"\n'
                f'  * Primary Intent: "{kw_ctx.get("primary_intent", "")}"\n'
                f'  * Secondary Intent: "{kw_ctx.get("secondary_intent", "")}"\n'
                f'  * Generate a fresh, natural headline, complete multi-word feature points (3-4 phrases, NEVER single words like "AI" or "Scalable"), CTA, visual_concept, and image_prompt without inventing metrics, pricing, certifications, or unrelated capabilities.'
            )

        constraints_block = (
            "\nUSER-PROVIDED FACTUAL CONSTRAINTS (RESPECT THESE EXACTLY, NEVER FABRICATE OTHERS):\n" + "\n".join(constraints_list) + "\n"
            if constraints_list
            else "\nNOTE: No specific salary, experience, location, employment type, metrics, dates, or fees were supplied beyond the brief itself. Omit any unsupplied operational claims!\n"
        )

        feedback_block = ""
        if validation_feedback:
            feedback_block = f"""
VALIDATION CORRECTION REQUIRED FROM PREVIOUS ATTEMPT:
The previous JSON output failed quality or factual validation for these exact reasons:
{validation_feedback}
Fix ALL listed issues strictly without inventing facts or duplicating fields.
"""

        mode_line = (
            'SELECTION MODE: AUTOMATIC (Analyze the brief and select the best `detected_category` and `selected_template_id` from TEMPLATE_REGISTRY. If the brief is too ambiguous to identify a meaningful subject, set `requires_clarification: true`.)'
            if selection_mode == "auto"
            else f'SELECTION MODE: MANUAL OVERRIDE (Authoritative category: "{category}"{f", template: {manual_template_id}" if manual_template_id else ""})'
        )

        return f"""ANALYZE AND FULFILL THE FOLLOWING USER BRIEF:

USER INPUT BRIEF: "{topic}"
{mode_line}

{brand_block}
{constraints_block}{feedback_block}
DECONSTRUCT THE BRIEF:
1. Strip all generation directives ("generate a poster", "verify headline", etc.).
2. Determine `detected_category`, `selected_template_id`, `selection_reason`, `topic_intent`, `target_audience`, `content_type`, `confidence_score`, `interpreted_intent`, `extracted_subject`, and `missing_information`.
3. Generate high-impact `poster_content` focused SOLELY on `extracted_subject` matching the chosen template's fields. Only include `product_name`, `features`, `stages`, `highlight_metric`, or `badges` when supported by the brief/category — otherwise use `null` or `[]`.
4. Produce an independently written, complete `linkedin_caption` expanding on the brief.

Return pure JSON only conforming to the Dual-Output contract."""

    def extract_and_parse_json(self, text: str) -> Optional[Dict[str, Any]]:
        if not text:
            return None
        text = text.strip()

        # 1. Direct parse attempt
        try:
            return json.loads(text)
        except Exception:
            pass

        # 2. Markdown fence removal
        fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text, re.IGNORECASE)
        if fence_match:
            try:
                return json.loads(fence_match.group(1).strip())
            except Exception:
                pass

        # 3. Bracket extraction
        bracket_match = re.search(r"\{[\s\S]*\}", text)
        if bracket_match:
            try:
                return json.loads(bracket_match.group(0))
            except Exception:
                # Attempt minor repair: remove trailing commas
                repaired = re.sub(r",\s*([}\]])", r"\1", bracket_match.group(0))
                try:
                    return json.loads(repaired)
                except Exception:
                    pass

        return None

    def normalize_dual_output(
        self,
        raw: Dict[str, Any],
        topic: str,
        category: str,
        brand: Optional[Dict[str, Any]] = None,
        user_constraints: Optional[Dict[str, Any]] = None,
        selection_mode: str = "manual",
        manual_template_id: Optional[str] = None
    ) -> DualOutputContract:
        brand = brand or {}
        user_constraints = user_constraints or {}

        pc = raw.get("poster_content") or {}
        lc = raw.get("linkedin_caption") or {}
        md = raw.get("generation_metadata") or {}

        raw_model_cat_raw = raw.get("detected_category") or md.get("category") or raw.get("category")
        raw_model_cat = self.normalize_category_id(raw_model_cat_raw) if raw_model_cat_raw else None
        fallback_cat = self.normalize_category_id(category) or "knowledge"

        if selection_mode == "auto" and raw_model_cat in VALID_CATEGORIES:
            authoritative_cat = raw_model_cat
            category_mismatch = None
        else:
            authoritative_cat = fallback_cat
            category_mismatch = None
            if raw_model_cat and raw_model_cat != authoritative_cat:
                category_mismatch = f"model_returned:{raw_model_cat}!=selected:{authoritative_cat}"

        # Validate selected_template_id against TEMPLATE_REGISTRY & category compatibility
        raw_tpl = str(raw.get("selected_template_id") or "").strip()
        if selection_mode == "manual" and manual_template_id in VALID_TEMPLATE_IDS:
            selected_template_id = manual_template_id
        elif raw_tpl in VALID_TEMPLATE_IDS:
            selected_template_id = raw_tpl
        else:
            selected_template_id = "hiring-master-1080" if authoritative_cat == "hiring" else "signature-orange-1080"

        # Enforce strict category <-> template safety (never put hiring on services or services on hiring)
        if authoritative_cat == "hiring":
            selected_template_id = "hiring-master-1080"
        elif selected_template_id == "hiring-master-1080":
            selected_template_id = "signature-orange-1080"
        elif authoritative_cat != "services" and selected_template_id == "services-fixed-1080":
            selected_template_id = "signature-orange-1080"

        selection_reason = str(raw.get("selection_reason") or f"Selected {selected_template_id} for {authoritative_cat} content.").strip()
        topic_intent = str(raw.get("topic_intent") or raw.get("interpreted_intent") or authoritative_cat).strip()
        target_audience = str(raw.get("target_audience") or pc.get("target_audience") or md.get("target_audience") or "B2B professionals").strip()
        content_type = str(raw.get("content_type") or md.get("content_type") or authoritative_cat).strip()
        try:
            confidence_score = max(0.0, min(1.0, float(raw.get("confidence_score", 0.85))))
        except Exception:
            confidence_score = 0.85

        interpreted_intent = (raw.get("interpreted_intent") or "").strip() or f"Create {authoritative_cat} content"

        # Subject extraction from model, cleaned of directives
        raw_subject = md.get("extracted_subject") or pc.get("primary_subject") or raw.get("extracted_subject") or raw.get("topic") or topic or ""
        clean_subject = self.sanitize_subject(str(raw_subject), authoritative_cat)
        if not clean_subject:
            clean_subject = self.sanitize_subject(topic, authoritative_cat)

        missing_info = raw.get("missing_information") or md.get("missing_information") or []
        if isinstance(missing_info, str):
            missing_info = [missing_info]
        elif not isinstance(missing_info, list):
            missing_info = []
        missing_info = [str(m).strip() for m in missing_info if str(m).strip()]

        # Badges: preserve Groq output only (zero hardcoded fallback badges)
        raw_badges = pc.get("badges")
        if isinstance(raw_badges, list):
            badges = [str(b).strip() for b in raw_badges if str(b).strip()][:5]
        else:
            badges = []

        # Caption key points: preserve Groq output only (zero hardcoded fallback key points)
        raw_lc_kps = lc.get("key_points")
        if isinstance(raw_lc_kps, list):
            key_points = [str(kp).strip() for kp in raw_lc_kps if str(kp).strip()][:6]
        else:
            key_points = []

        # Caption body: preserve Groq output only (zero hardcoded paragraphs)
        raw_body = lc.get("body")
        if isinstance(raw_body, str) and raw_body.strip():
            body = [raw_body.strip()]
        elif isinstance(raw_body, list):
            body = [str(b).strip() for b in raw_body if str(b).strip()][:4]
        else:
            body = []

        # Caption hashtags: preserve Groq output cleanly (zero fabricated tag templates)
        raw_tags = lc.get("hashtags")
        if isinstance(raw_tags, list):
            seen_tags = set()
            hashtags = []
            for t in raw_tags:
                ts = str(t).strip()
                if not ts:
                    continue
                tag = ts if ts.startswith("#") else f"#{ts}"
                if tag.lower() not in seen_tags:
                    seen_tags.add(tag.lower())
                    hashtags.append(tag)
            hashtags = hashtags[:5]
        else:
            hashtags = []

        # Image prompt: sanitize text rules ONLY if Groq returned one (never invent a fallback image_prompt in Python)
        raw_img_prompt = pc.get("image_prompt")
        clean_prompt: Optional[str] = None
        if isinstance(raw_img_prompt, str) and raw_img_prompt.strip():
            cp = re.sub(r"\b(with text|with title|text saying|letters|words|typography|watermark|logo)\b", "", raw_img_prompt, flags=re.IGNORECASE).strip().rstrip(",.")
            neg_terms = []
            if "no text" not in cp.lower():
                neg_terms.append("no text")
            if "no letters" not in cp.lower():
                neg_terms.append("no letters")
            if "no logos" not in cp.lower() and "no logo" not in cp.lower():
                neg_terms.append("no logos")
            clean_prompt = f"{cp}, {', '.join(neg_terms)}" if neg_terms else cp

        # Headline sanitation (returns "" if polluted/missing, no template invention)
        raw_headline = pc.get("headline") or ""
        clean_headline = self.sanitize_headline(str(raw_headline), clean_subject, authoritative_cat)

        # Product name validation (strictly None unless category=='product' and genuinely named/valid)
        clean_prod_name = self.validate_product_name(
            pc.get("product_name"),
            authoritative_cat,
            topic,
            clean_subject,
            brand
        )

        # Features: ONLY accept explicit model feature objects when features were supplied in brief or constraints
        raw_features = pc.get("features")
        clean_features: List[Dict[str, Any]] = []
        features_supplied = self.has_supplied_features(topic, user_constraints)
        if features_supplied and isinstance(raw_features, list):
            seen_titles = set()
            for f in raw_features[:5]:
                if isinstance(f, dict) and str(f.get("title") or "").strip():
                    title_str = str(f.get("title")).strip()
                    desc_str = str(f.get("desc") or f.get("description") or "").strip()
                    if title_str.lower() not in seen_titles:
                        seen_titles.add(title_str.lower())
                        clean_features.append({"title": title_str, "desc": desc_str})

        # Stages: ONLY accept explicit model stages when career-roadmap, NEVER synthesize from badges
        raw_stages = pc.get("stages")
        clean_stages: List[Dict[str, Any]] = []
        if authoritative_cat == "career-roadmap" and isinstance(raw_stages, list):
            for idx, st in enumerate(raw_stages[:6]):
                if isinstance(st, dict) and (st.get("role") or st.get("title")):
                    role_str = str(st.get("role") or st.get("title")).strip()
                    clean_stages.append({
                        "stage": st.get("stage") or (idx + 1),
                        "num": st.get("num") or f"0{idx + 1}",
                        "role": role_str,
                        "title": str(st.get("title") or role_str).strip(),
                        "years": str(st.get("years") or "").strip() if st.get("years") else None,
                        "badge": str(st.get("badge") or "").strip() if st.get("badge") else None,
                        "skills": str(st.get("skills") or "").strip() if st.get("skills") else None,
                        "desc": str(st.get("desc") or st.get("description") or "").strip() if (st.get("desc") or st.get("description")) else None,
                        "points": [str(pt).strip() for pt in st.get("points", []) if str(pt).strip()] if isinstance(st.get("points"), list) else []
                    })

        # Poster key points: preserve Groq output only (zero fallback copy from caption or static strings)
        raw_pc_key_points = pc.get("key_points")
        clean_pc_key_points: List[str] = []
        if isinstance(raw_pc_key_points, list):
            clean_pc_key_points = [str(kp).strip() for kp in raw_pc_key_points if str(kp).strip()][:5]

        # Exact metric verification
        highlight_metric = self.validate_highlight_metric(
            pc.get("highlight_metric"),
            topic,
            user_constraints,
            brand
        )

        def _clean_opt_str(val: Any) -> Optional[str]:
            if val is None:
                return None
            s = str(val).strip()
            return s if s else None

        poster_obj = PosterContent(
            eyebrow=_clean_opt_str(pc.get("eyebrow")),
            headline=clean_headline,
            section_heading=_clean_opt_str(pc.get("section_heading")),
            subheadline=_clean_opt_str(pc.get("subheadline")),
            primary_subject=clean_subject or None,
            product_name=clean_prod_name,
            key_message=_clean_opt_str(pc.get("key_message")),
            secondary_message=_clean_opt_str(pc.get("secondary_message")),
            description=_clean_opt_str(pc.get("description")),
            target_audience=_clean_opt_str(pc.get("target_audience")),
            features=clean_features,
            key_points=clean_pc_key_points,
            stages=clean_stages,
            highlight_metric=highlight_metric,
            badges=badges,
            call_to_action=_clean_opt_str(pc.get("call_to_action")),
            visual_concept=_clean_opt_str(pc.get("visual_concept")) or (f"Editorial visual concept for {clean_subject}" if clean_subject else None),
            image_keyword=_clean_opt_str(pc.get("image_keyword")),
            image_prompt=clean_prompt or (f"Clean minimal editorial scene representing {clean_subject}" if clean_subject else None)
        )

        caption_obj = LinkedInCaption(
            hook=str(lc.get("hook") or "").strip(),
            body=body,
            key_points=key_points,
            call_to_action=_clean_opt_str(lc.get("call_to_action")),
            hashtags=hashtags
        )

        # Protect product ownership claims (Phase 5A Section 5)
        # Never claim "developed by {company}" or "created by {company}" unless company is explicitly in topic or constraints
        comp_name = (brand.get("companyName") or "").strip()
        if comp_name and comp_name.lower() not in (topic or "").lower() and comp_name.lower() not in str(user_constraints).lower():
            ownership_pattern = rf"\s*(?:developed|created|built|engineered|designed|owned)\s+by\s+{re.escape(comp_name)}\b"
            if poster_obj.description:
                d_clean = re.sub(ownership_pattern, "", poster_obj.description, flags=re.IGNORECASE).strip()
                d_clean = re.sub(r"\s{2,}", " ", d_clean)
                d_clean = re.sub(r"\s+\.", ".", d_clean)
                poster_obj.description = d_clean
            if caption_obj.hook:
                c_clean = re.sub(ownership_pattern, "", caption_obj.hook, flags=re.IGNORECASE).strip()
                caption_obj.hook = re.sub(r"\s{2,}", " ", c_clean)
            if caption_obj.body:
                sanitized_body = []
                for b_para in caption_obj.body:
                    b_clean = re.sub(ownership_pattern, "", b_para, flags=re.IGNORECASE).strip()
                    b_clean = re.sub(r"\s{2,}", " ", b_clean)
                    b_clean = re.sub(r"\s+\.", ".", b_clean)
                    if b_clean:
                        sanitized_body.append(b_clean)
                caption_obj.body = sanitized_body

        provided_facts = []
        raw_pf = md.get("provided_facts")
        if isinstance(raw_pf, list):
            provided_facts = [str(x).strip() for x in raw_pf if str(x).strip()]

        metadata_obj = GenerationMetadata(
            category=authoritative_cat,
            content_type=str(md.get("content_type") or authoritative_cat).strip(),
            tone=str(md.get("tone") or "professional").strip(),
            target_audience=str(md.get("target_audience") or "target_audience").strip(),
            extracted_subject=clean_subject,
            model_used=self.default_model or "qwen/qwen3.8-27b",
            category_mismatch_recorded=category_mismatch,
            provided_facts=provided_facts,
            missing_information=missing_info
        )

        return DualOutputContract(
            category=authoritative_cat,
            topic=clean_subject or topic,
            detected_category=authoritative_cat,
            selected_template_id=selected_template_id,
            selection_reason=selection_reason,
            topic_intent=topic_intent,
            target_audience=target_audience,
            content_type=content_type,
            confidence_score=confidence_score,
            selection_mode=selection_mode,
            interpreted_intent=interpreted_intent,
            extracted_subject=clean_subject,
            missing_information=missing_info,
            requires_clarification=bool(raw.get("requires_clarification", False)),
            clarification_question=raw.get("clarification_question"),
            platform="linkedin",
            poster_content=poster_obj,
            linkedin_caption=caption_obj,
            generation_metadata=metadata_obj
        )

    def validate_generated_output(
        self,
        dual: DualOutputContract,
        raw: Dict[str, Any],
        topic: str,
        authoritative_cat: str,
        brand: Optional[Dict[str, Any]] = None,
        user_constraints: Optional[Dict[str, Any]] = None
    ) -> List[str]:
        """Validates semantic quality, field independence, and strict factual truthfulness prior to accepting output."""
        errors: List[str] = []
        pc = dual.poster_content
        lc = dual.linkedin_caption
        raw_pc = (raw.get("poster_content") or {}) if isinstance(raw, dict) else {}

        if not pc or not lc:
            return ["Missing poster_content or linkedin_caption object."]

        # 1. Valid, non-mechanical headline (must not copy or merely rearrange input keyword)
        h = (pc.headline or "").strip()
        topic_clean = (topic or "").strip().rstrip(".?!").lower()
        h_clean = h.rstrip(".?!").lower()
        if not h or len(h) < 8 or len(h.split()) < 3:
            errors.append("poster_content.headline must be a clear, meaningful multi-word headline (>=3 words).")
        elif topic_clean and (h_clean == topic_clean or (len(topic_clean.split()) >= 2 and set(h_clean.split()) == set(topic_clean.split()))):
            errors.append("poster_content.headline copied or rearranged the input keyword; write an original promotional/editorial headline.")

        # 2. Valid extracted subject
        if not (dual.extracted_subject or "").strip():
            errors.append("extracted_subject is empty.")

        # 3. Category match
        if dual.detected_category != authoritative_cat:
            errors.append(f"Category mismatch: expected '{authoritative_cat}', got '{dual.detected_category}'.")

        # 4. Unrequested / fabricated product_name
        raw_prod = raw_pc.get("product_name")
        if authoritative_cat != "product" and raw_prod not in (None, "", "null"):
            errors.append(f"product_name must be null for non-product category '{authoritative_cat}'.")
        elif authoritative_cat == "product" and raw_prod not in (None, "", "null"):
            if not self._is_product_name_supported(str(raw_prod), topic, brand):
                errors.append(
                    f"product_name '{raw_prod}' was invented without appearing in the user brief or brand context; set product_name to null when unnamed."
                )

        # 5. Unsupported quantitative metrics/guarantees in poster fields
        allowed_lower = self._allowed_fact_corpus(topic, user_constraints, brand).lower()
        if raw_pc.get("highlight_metric") not in (None, "", "null") and pc.highlight_metric is None:
            errors.append(
                f"highlight_metric '{raw_pc.get('highlight_metric')}' is unsupported by user brief/constraints; set highlight_metric to null."
            )
        text_to_scan = " ".join(
            x for x in [pc.headline, pc.subheadline, pc.key_message, pc.description] if x
        )
        suspicious_claims = re.findall(
            r"(?:[$₹€£]\s?\d+(?:[.,]\d+)?(?:\s?[kKmMbB])?|\b\d+(?:\.\d+)?\s?%|\b\d+(?:\.\d+)?\s*(?:LPA|CTC|uptime|SLA|ROI)\b|\b\d+x\s+faster\b)",
            text_to_scan,
            re.IGNORECASE
        )
        for claim in suspicious_claims:
            num_tok = re.search(r"\d+(?:[.,]\d+)?", claim)
            if num_tok and not re.search(rf"(?<!\d){re.escape(num_tok.group(0))}(?!\d)", allowed_lower):
                errors.append(f"Unsupported quantitative claim '{claim}' detected; omit unverified figures.")
                break

        # 6. Boilerplate filler, single-word fragments & duplicate-word check on key_points
        banned_fillers = [
            "strategic velocity and high-impact execution",
            "build smarter, scalable operations with verified domain engineering",
            "solid knowledge of modern technologies and frameworks",
            "measurable outcomes and operational velocity",
            "follow infinitetech ai",
        ]
        all_points = [p.lower() for p in (pc.key_points or []) + (lc.key_points or [])]
        for pt in all_points:
            if any(b in pt for b in banned_fillers):
                errors.append(f"Generic filler phrasing detected in key_points: '{pt[:50]}'.")
                break
            if re.search(r"\b(\w+)\s+\1\b", pt, re.IGNORECASE):
                errors.append(f"Duplicate adjacent word detected in key_points: '{pt[:50]}'.")
                break

        if authoritative_cat != "festival":
            poster_pts = [str(p).strip() for p in (pc.key_points or []) if str(p).strip()]
            single_word_pts = [p for p in poster_pts if len(p.split()) < 2]
            if single_word_pts:
                errors.append(f"Feature/key_points must be complete multi-word phrases, not isolated words: {single_word_pts[:3]}.")
        else:
            fest_leak_pat = re.compile(
                r"\b(get\s+a?\s*free\s+quote|book\s+a\s+demo|schedule\s+a\s+call|ai\s+development\s+services|ai\s+systems?|custom\s+ai|automation\s+workflows?|chatbots?|virtual\s+assistants?|inventory\s+optimization|predictive\s+solutions?|business\s+operations|software\s+development|our\s+capabilities|contact\s+sales|buy\s+now|consulting\s+services)\b",
                re.IGNORECASE,
            )
            festival_text = " ".join(
                x for x in [
                    pc.headline, pc.subheadline, pc.description, pc.call_to_action,
                    pc.visual_concept, pc.image_prompt, *(pc.key_points or []), *(pc.badges or [])
                ] if x
            )
            if fest_leak_pat.search(festival_text):
                errors.append("Festival poster cannot contain AI services, business features, or sales CTA language.")
            if len((pc.description or pc.subheadline or "").strip()) < 15:
                errors.append("Festival poster must include a culturally appropriate supporting description.")
            fest_stop = {"happy", "wishes", "greeting", "greetings", "festival", "festive", "celebration", "celebrate", "poster", "post", "wish", "for", "the", "and", "with", "of", "on", "to", "a", "an", "day", "eve"}
            topic_tokens = [w for w in re.findall(r"[a-z0-9]+", (topic or "").lower()) if len(w) >= 3 and w not in fest_stop]
            if topic_tokens:
                combined_out = " ".join(x for x in [pc.headline, pc.eyebrow, pc.subheadline, pc.description] if x).lower()
                if not any(tok in combined_out for tok in topic_tokens):
                    errors.append(f"Festival poster text must reference the requested occasion ({', '.join(topic_tokens[:3])}).")
            fest_pts = [
                re.sub(r'^[•✓\-\*\d\.]+\s*', '', str(x)).strip()
                for x in (pc.key_points or [])
                if str(x).strip() and not fest_leak_pat.search(str(x))
            ]
            if len(fest_pts) != 3:
                errors.append(f"Festival poster_content.key_points must contain exactly 3 meaningful bullet points (got {len(fest_pts)}).")
            else:
                short_pts = [pt for pt in fest_pts if len(re.findall(r"[A-Za-z0-9']+", pt)) < 4]
                if short_pts:
                    errors.append(f"Each festival bullet point must be a complete phrase with at least 4 words, never isolated keywords: {short_pts}.")
                norm_pts = [re.sub(r"[^a-z0-9\s]", "", pt.lower()).strip() for pt in fest_pts]
                if len(set(norm_pts)) < len(norm_pts):
                    errors.append("Festival bullet points must not contain duplicates.")
                else:
                    fest_sw = {"and", "the", "for", "with", "of", "in", "to", "our", "all", "every", "a", "an", "that", "who", "from"}
                    tok_sets = [
                        {w for w in n.split() if len(w) >= 3 and w not in fest_sw}
                        for n in norm_pts
                    ]
                    for i in range(len(tok_sets)):
                        for j in range(i + 1, len(tok_sets)):
                            if tok_sets[i] and tok_sets[j]:
                                overlap = len(tok_sets[i] & tok_sets[j]) / min(len(tok_sets[i]), len(tok_sets[j]))
                                if overlap >= 0.7:
                                    errors.append("Festival bullet points are repetitive; provide 3 distinct celebration highlights.")
                                    break
            topic_low = (topic or "").lower()
            if not any(f in topic_low for f in ["diwali", "deepavali", "deepawali", "hanukkah", "karthigai"]):
                if re.search(r"\bfestival of lights\b", festival_text, re.IGNORECASE):
                    errors.append("Do not refer to non-Diwali celebrations as 'Festival of Lights'.")
            unrequested_years = [y for y in re.findall(r"\b(202[0-5])\b", f"{pc.headline or ''} {pc.eyebrow or ''}") if y not in topic_low]
            if unrequested_years:
                errors.append(f"Do not include unrequested past year {unrequested_years[0]} in festival headline or eyebrow.")
            named_festivals = [
                "diwali", "deepavali", "pongal", "sankranti", "christmas", "eid", "ramadan",
                "holi", "onam", "hanukkah", "thanksgiving", "easter", "nowruz", "songkran",
                "navratri", "vinayagar", "ganesh", "independence", "women", "teacher", "tamil", "puthandu", "baisakhi"
            ]
            if not any(f in topic_low for f in named_festivals):
                out_low = " ".join(x for x in [pc.headline, pc.eyebrow, pc.subheadline, pc.description] if x).lower()
                invented = [f for f in named_festivals if re.search(rf"\b{re.escape(f)}\b", out_low)]
                if invented:
                    errors.append(f"Ambiguous festival input must use a broadly appropriate greeting without assuming a specific occasion ({invented[0]}).")

        # 6b. Visual concept & image search prompt required for future image asset management
        if not (pc.visual_concept or "").strip() or len((pc.visual_concept or "").strip()) < 6:
            errors.append("poster_content.visual_concept must describe a meaningful visual scene for the topic.")
        if not (pc.image_prompt or "").strip() or len((pc.image_prompt or "").strip()) < 10:
            errors.append("poster_content.image_prompt must provide a descriptive image search prompt.")

        # 7. Independent LinkedIn caption (hook + non-empty body)
        hook_clean = (lc.hook or "").strip()
        body_text = " ".join(lc.body or []).strip()
        if len(hook_clean) < 10:
            errors.append("linkedin_caption.hook is missing or too short.")
        if len(body_text) < 30:
            errors.append("linkedin_caption.body must contain at least one substantive paragraph.")
        if body_text and body_text.lower() == h.lower():
            errors.append("linkedin_caption.body cannot simply repeat the poster headline.")

        # 8. Field independence (no exact duplication across core fields)
        if pc.subheadline and pc.subheadline.strip().lower() == h.lower():
            errors.append("poster_content.subheadline duplicates poster_content.headline.")
        if pc.description and pc.key_message and pc.description.strip().lower() == pc.key_message.strip().lower():
            errors.append("poster_content.description duplicates poster_content.key_message.")
        if pc.product_name and pc.product_name.strip().lower() == h.lower():
            errors.append("poster_content.product_name cannot duplicate poster_content.headline.")

        return errors

    def format_legacy_post(
        self,
        dual: DualOutputContract,
        brand: Optional[Dict[str, Any]] = None,
        topic: str = "",
        user_constraints: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Pure mapping from validated DualOutputContract to legacy field keys. Zero invented content."""
        brand = brand or {}
        company = (brand.get("companyName") or "").strip()
        website = (brand.get("websiteUrl") or "").strip()
        supplied = self.extract_supplied_facts(topic or dual.topic or "", user_constraints)

        pc = dual.poster_content or PosterContent(headline="", highlight_metric=None, badges=[], features=[], key_points=[], stages=[])
        lc = dual.linkedin_caption or LinkedInCaption(hook="", body=[], key_points=[], call_to_action=None, hashtags=[])

        # Build clean formatted caption purely from Groq caption fields
        caption_parts = []
        if lc.hook:
            caption_parts.append(lc.hook)
        if lc.body:
            caption_parts.append("\n\n".join(lc.body))
        if lc.key_points:
            bullets = "\n".join([f"• {kp.lstrip('•✓-* ')}" for kp in lc.key_points])
            caption_parts.append(f"Key Highlights:\n{bullets}")
        if lc.call_to_action:
            caption_parts.append(lc.call_to_action)

        signoff = ""
        if company and website:
            signoff = f"—\n{company} ({website})"
        elif company:
            signoff = f"—\n{company}"

        if signoff and lc.hashtags:
            caption_parts.append(f"{signoff}\n\n{' '.join(lc.hashtags)}")
        elif lc.hashtags:
            caption_parts.append(" ".join(lc.hashtags))
        elif signoff:
            caption_parts.append(signoff)

        formatted_caption = "\n\n".join(caption_parts)
        active_subject = dual.extracted_subject or dual.topic

        # Pure mapping: empty lists stay empty; NEVER synthesize features when model omitted them
        features = list(pc.features or [])
        stages = list(pc.stages or [])
        active_points = list(pc.key_points or [])

        if dual.detected_category == "product":
            if features and not active_points:
                active_points = [
                    f"{f.get('title')}: {f.get('desc')}" if isinstance(f, dict) and f.get('desc') else (f.get('title') if isinstance(f, dict) else str(f))
                    for f in features
                ]
            elif not active_points and lc.key_points:
                active_points = [str(kp).strip() for kp in lc.key_points if str(kp).strip()][:3]
        elif dual.detected_category in ("services", "solutions"):
            if pc.badges and len(pc.badges) >= 3:
                active_points = [str(b).strip() for b in pc.badges if str(b).strip()]
            elif pc.key_points and len(pc.key_points) >= 3:
                active_points = [str(kp).strip() for kp in pc.key_points if str(kp).strip()]
            elif lc.key_points and len(lc.key_points) >= 3:
                active_points = [re.sub(r'^[•✓\-\*\d\.]+\s*', '', str(kp)).strip() for kp in lc.key_points if str(kp).strip()]
            elif pc.badges and len(pc.badges) > 0:
                active_points = [str(b).strip() for b in pc.badges if str(b).strip()]
            elif lc.key_points and len(lc.key_points) > 0:
                active_points = [re.sub(r'^[•✓\-\*\d\.]+\s*', '', str(kp)).strip() for kp in lc.key_points if str(kp).strip()]
            elif features and not active_points:
                active_points = [
                    f"{f.get('title')}: {f.get('desc')}" if isinstance(f, dict) and f.get('desc') else (f.get('title') if isinstance(f, dict) else str(f))
                    for f in features
                ]
            if len(active_points) == 0:
                active_points = self.derive_contextual_service_points(topic or dual.topic or pc.headline)
        elif dual.detected_category == "festival":
            fest_candidates = list(pc.key_points or [])
            sales_pat = re.compile(r"\b(quote|demo|consult|software|ai\s+development|ai\s+systems?|custom\s+ai|automation|chatbots?|virtual\s+assistants?|inventory\s+optimization|services|capabilities|buy\s+now|pricing|hire|apply)\b", re.IGNORECASE)
            active_points = [
                re.sub(r'^[•✓\-\*\d\.]+\s*', '', str(pt)).strip()
                for pt in fest_candidates
                if str(pt).strip() and not sales_pat.search(str(pt)) and len(re.findall(r"[A-Za-z0-9']+", str(pt))) >= 4
            ][:3]
        elif dual.detected_category in ("education", "career-roadmap", "knowledge"):
            if not active_points and pc.badges and len(pc.badges) >= 2:
                active_points = [str(b).strip() for b in pc.badges if str(b).strip()][:5]
            elif not active_points and lc.key_points and len(lc.key_points) >= 2:
                active_points = [re.sub(r'^[•✓\-\*\d\.]+\s*', '', str(kp)).strip() for kp in lc.key_points if str(kp).strip()][:5]

        clean_product_name = pc.product_name if dual.detected_category == "product" else None
        if dual.detected_category == "product":
            clean_cta = self.derive_contextual_product_cta(topic or dual.topic or pc.headline, pc.call_to_action)
        else:
            raw_cta = (pc.call_to_action or "").strip()
            is_sales_cta = bool(re.search(r"\b(quote|demo|schedule|book\s+a\s+call|buy\s+now|pricing|consult|hire|apply\s+now|services)\b", raw_cta, re.IGNORECASE))
            if dual.detected_category == "festival":
                if raw_cta and not is_sales_cta and raw_cta.lower() not in ("learn more", "click here", "read more", "see more", "null", "none"):
                    clean_cta = raw_cta
                else:
                    fest_ctas = ["Celebrate Together", "Share the Festive Joy", "Spread Happiness", "Join the Celebration"]
                    idx = sum(ord(c) for c in (topic or pc.headline or "")) % len(fest_ctas)
                    clean_cta = fest_ctas[idx]
            elif raw_cta and raw_cta.lower() not in ("learn more", "click here", "read more", "see more", "null", "none"):
                clean_cta = raw_cta
            elif dual.detected_category == "hiring":
                clean_cta = "Apply Now"
            elif dual.detected_category in ("services", "solutions"):
                clean_cta = raw_cta if raw_cta and raw_cta.lower() not in ("null", "none", "click here") else "Get Free Quote"
            elif dual.detected_category in ("education", "campus"):
                clean_cta = "Enroll Today"
            elif dual.detected_category == "engineer-life":
                clean_cta = "Join the Conversation"
            else:
                clean_cta = raw_cta or "Explore Insights"

        hiring_salary = supplied["salary"]
        if not hiring_salary and dual.detected_category == "hiring" and pc.highlight_metric:
            if re.search(r"(\$|₹|€|£|usd|inr|lpa|\/yr|\/year|ctc|per annum|\bk\b)", pc.highlight_metric, re.IGNORECASE):
                hiring_salary = pc.highlight_metric

        model_used = (
            dual.generation_metadata.model_used
            if dual.generation_metadata and dual.generation_metadata.model_used
            else (self.default_model or "qwen/qwen3.8-27b")
        )

        raw_subj_slug = re.sub(r"[^a-z0-9]+", "_", (dual.detected_category or "general").lower()).strip("_")
        return {
            "original_title": active_subject,
            "original_keyword": active_subject,
            "topic": active_subject,
            "formattedTopic": active_subject,
            "detected_category": dual.detected_category,
            "selected_category": dual.detected_category,
            "selected_template_id": dual.selected_template_id,
            "template_suitability": "suitable" if dual.selected_template_id in VALID_TEMPLATE_IDS else "closest_match",
            "template_suitability_note": dual.selection_reason,
            "suggested_asset_label": raw_subj_slug,
            "selection_reason": dual.selection_reason,
            "template_selection_reason": dual.selection_reason,
            "topic_intent": dual.topic_intent,
            "content_purpose": dual.topic_intent or dual.interpreted_intent,
            "industry": dual.content_type or dual.detected_category,
            "target_audience": dual.target_audience,
            "content_type": dual.content_type,
            "confidence_score": dual.confidence_score,
            "selection_mode": dual.selection_mode,
            "interpreted_intent": dual.interpreted_intent,
            "extracted_subject": dual.extracted_subject,
            "missing_information": dual.missing_information,
            "requires_clarification": dual.requires_clarification,
            "clarification_question": dual.clarification_question,
            "headline": pc.headline,
            "headlinePrefix": pc.eyebrow or "",
            "supportingHeading": (getattr(pc, "section_heading", None) or "").strip(),
            "tagline": pc.subheadline or "",
            "keyMessage": pc.key_message or "",
            "secondaryMessage": pc.secondary_message or pc.key_message or "",
            "description": (pc.description or pc.subheadline or pc.key_message or "") if dual.detected_category == "festival" else (pc.description or ""),
            "keyPoints": active_points,
            "points": active_points,
            "targetAudience": getattr(pc, "target_audience", None) or (dual.generation_metadata.target_audience if dual.generation_metadata else "") or "",
            "visualType": pc.visual_concept or "",
            "image_keyword": pc.image_keyword or "",
            "cta": clean_cta,
            "hashtags": lc.hashtags,
            "caption": formatted_caption,
            "imagePrompt": pc.image_prompt or "",
            "category": dual.category,
            "source": "groq",
            "model_used": model_used,

            # Product legacy fields (strictly null / [] if omitted)
            "productName": clean_product_name,
            "features": features,

            # Hiring legacy fields (strictly null unless supplied!)
            "role": active_subject if dual.detected_category == "hiring" else None,
            "roleTitle": active_subject if dual.detected_category == "hiring" else None,
            "techStack": list(pc.badges or []),
            "requirements": active_points,
            "experience": supplied["experience"],
            "salary": hiring_salary,
            "fresherSalary": None,
            "jobType": supplied["jobType"],
            "location": supplied["location"],

            # Services legacy fields
            "serviceName": active_subject if dual.detected_category == "services" else None,
            "deliverables": active_points,
            "keyBenefits": list(pc.badges or []),

            # Festival legacy fields
            "festiveTitle": pc.headline if dual.detected_category == "festival" else None,
            "festiveWishes": pc.subheadline or "",

            # Education legacy fields
            "programTitle": active_subject if dual.detected_category == "education" else None,
            "pillars": list(pc.badges or []),
            "kicker": pc.eyebrow or "",

            # Career roadmap / Life of an engineer legacy fields (NEVER synthesized from badges)
            "stages": stages,

            # Dual-output embedded objects
            "poster_content": pc.dict(),
            "linkedin_caption": lc.dict(),
            "generation_metadata": dual.generation_metadata.dict() if dual.generation_metadata else {},
            "dual_output": dual.dict()
        }

    def generate(
        self,
        topic: str,
        category: Optional[str] = None,
        brand: Optional[Dict[str, Any]] = None,
        is_headline: bool = False,
        user_constraints: Optional[Dict[str, Any]] = None,
        timeout: int = 25,
        selection_mode: str = "auto",
        manual_template_id: Optional[str] = None,
        log_context: Optional[Dict[str, Any]] = None,
    ) -> GroqGenerateResponse:
        """Server-side Groq generation with LLM-driven classification & template selection (or manual override)."""
        model = self.default_model or "qwen/qwen3.8-27b"
        if not self.api_key:
            return GroqGenerateResponse(
                success=False,
                model_used=model,
                error="Groq API key not configured on backend server."
            )

        # 1. Ambiguity & Missing Subject Detection (Phase 2.3)
        explicit_cat = category if selection_mode == "manual" else None
        analysis = self.analyze_prompt_clarification(topic, explicit_cat)
        if analysis["requires_clarification"]:
            contract = DualOutputContract(
                category=analysis["detected_category"],
                topic=topic,
                detected_category=analysis["detected_category"],
                selection_mode=selection_mode,
                interpreted_intent=analysis["interpreted_intent"],
                extracted_subject="",
                missing_information=analysis["missing_information"],
                requires_clarification=True,
                clarification_question=analysis["clarification_question"],
                platform="linkedin",
                poster_content=None,
                linkedin_caption=None,
                generation_metadata=None
            )
            return GroqGenerateResponse(
                success=True,
                requires_clarification=True,
                clarification_question=analysis["clarification_question"],
                model_used=model,
                data={
                    "topic": topic,
                    "formattedTopic": topic,
                    "category": analysis["detected_category"],
                    "detected_category": analysis["detected_category"],
                    "selection_mode": selection_mode,
                    "interpreted_intent": analysis["interpreted_intent"],
                    "extracted_subject": "",
                    "missing_information": analysis["missing_information"],
                    "requires_clarification": True,
                    "clarification_question": analysis["clarification_question"],
                    "source": "groq",
                    "model_used": model
                },
                dual_output=contract
            )

        active_cat = analysis["detected_category"]
        system_prompt = self.build_system_prompt(active_cat, selection_mode=selection_mode, manual_template_id=manual_template_id)

        start_ts = time.monotonic()
        validation_feedback: Optional[str] = None
        last_err: Optional[str] = None
        last_val_err: Optional[str] = None

        # Multi-model fallback cascade preserving configured order
        candidate_models: List[str] = []
        raw_candidates = [self.default_model, "qwen/qwen3.8-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"]
        for cm in raw_candidates:
            if cm and cm not in candidate_models:
                candidate_models.append(cm)

        eligible_models: List[str] = []
        for cm in candidate_models:
            rem = self._get_cooldown_remaining(cm)
            if rem > 0:
                self._log_attempt(
                    log_context,
                    model=cm,
                    stage="cooldown_skip",
                    http_status=None,
                    retry_decision="skip_cooldown",
                    cooldown_duration=rem,
                    validation_result="skipped",
                    fallback_decision="next_model",
                    duration_ms=int((time.monotonic() - start_ts) * 1000),
                    final_status="skipped",
                )
            else:
                eligible_models.append(cm)

        if not eligible_models:
            last_err = "All configured Groq models are currently in rate-limit cooldown. Retry shortly."
            self._log_attempt(
                log_context,
                model=candidate_models[0] if candidate_models else model,
                stage="cooldown_exhausted",
                http_status=429,
                retry_decision="abort_all_in_cooldown",
                cooldown_duration=0.0,
                validation_result="not_run",
                fallback_decision="none_available",
                duration_ms=int((time.monotonic() - start_ts) * 1000),
                final_status="failed",
            )
            return GroqGenerateResponse(
                success=False,
                model_used=candidate_models[0] if candidate_models else model,
                error=f"Groq API generation failed: {last_err}",
            )

        for model_idx, active_model in enumerate(eligible_models):
            is_last_model = (model_idx == len(eligible_models) - 1)

            # Up to 2 logical attempts per model (initial + 1 controlled regeneration)
            for gen_attempt in range(1, 3):
                user_prompt = self.build_user_prompt(
                    topic,
                    active_cat,
                    brand,
                    user_constraints,
                    validation_feedback=validation_feedback,
                    selection_mode=selection_mode,
                    manual_template_id=manual_template_id
                )

                parsed: Optional[Dict[str, Any]] = None
                rate_limited = False
                transport_failed = False
                permanent_error = False

                max_retries = 3 if is_last_model else 1
                for transport_try in range(1, max_retries + 1):
                    try:
                        resp = requests.post(
                            "https://api.groq.com/openai/v1/chat/completions",
                            headers={
                                "Authorization": f"Bearer {self.api_key}",
                                "Content-Type": "application/json"
                            },
                            json={
                                "model": active_model,
                                "messages": [
                                    {"role": "system", "content": system_prompt},
                                    {"role": "user", "content": user_prompt}
                                ],
                                "temperature": 0.4 if gen_attempt == 1 else 0.25,
                                "max_tokens": 2500,
                                "response_format": {"type": "json_object"}
                            },
                            timeout=timeout
                        )

                        if resp.status_code == 429:
                            last_err = f"Model {active_model} rate limited (HTTP 429)"
                            rate_limited = True
                            transport_failed = True
                            retry_wait = self._parse_retry_after(resp)
                            recorded_cd = self._record_model_cooldown(active_model, retry_wait)
                            will_retry = is_last_model and transport_try < max_retries
                            self._log_attempt(
                                log_context,
                                model=active_model,
                                stage=f"transport_gen_{gen_attempt}_try_{transport_try}",
                                http_status=429,
                                retry_decision="retry_wait" if will_retry else ("cascade_next_model" if not is_last_model else "exhausted_429"),
                                cooldown_duration=recorded_cd,
                                validation_result="not_run",
                                fallback_decision="next_model" if not will_retry and not is_last_model else "none",
                                duration_ms=int((time.monotonic() - start_ts) * 1000),
                                final_status="retrying" if will_retry else "rate_limited",
                            )
                            if not will_retry:
                                break
                            time.sleep(min(retry_wait, 10.0))
                            continue

                        if resp.status_code in (401, 403):
                            last_err = f"Groq authentication/permission error (HTTP {resp.status_code})"
                            permanent_error = True
                            transport_failed = True
                            self._log_attempt(
                                log_context,
                                model=active_model,
                                stage=f"transport_gen_{gen_attempt}_try_{transport_try}",
                                http_status=resp.status_code,
                                retry_decision="abort_permanent_auth_error",
                                cooldown_duration=0.0,
                                validation_result="not_run",
                                fallback_decision="abort",
                                duration_ms=int((time.monotonic() - start_ts) * 1000),
                                final_status="failed",
                            )
                            break

                        if resp.status_code == 400:
                            last_err = f"Model {active_model} rejected malformed request (HTTP 400)"
                            transport_failed = True
                            self._log_attempt(
                                log_context,
                                model=active_model,
                                stage=f"transport_gen_{gen_attempt}_try_{transport_try}",
                                http_status=400,
                                retry_decision="no_retry_400",
                                cooldown_duration=0.0,
                                validation_result="not_run",
                                fallback_decision="next_model" if not is_last_model else "abort",
                                duration_ms=int((time.monotonic() - start_ts) * 1000),
                                final_status="failed",
                            )
                            break

                        if resp.status_code != 200:
                            last_err = f"Model {active_model} returned HTTP {resp.status_code}"
                            transport_failed = True
                            will_retry = is_last_model and transport_try < max_retries
                            self._log_attempt(
                                log_context,
                                model=active_model,
                                stage=f"transport_gen_{gen_attempt}_try_{transport_try}",
                                http_status=resp.status_code,
                                retry_decision="retry_transient" if will_retry else "cascade_next_model",
                                cooldown_duration=0.0,
                                validation_result="not_run",
                                fallback_decision="next_model" if not will_retry and not is_last_model else "none",
                                duration_ms=int((time.monotonic() - start_ts) * 1000),
                                final_status="retrying" if will_retry else "transport_error",
                            )
                            if not will_retry:
                                break
                            time.sleep(1.5)
                            continue

                        res_json = resp.json()
                        raw_content = res_json.get("choices", [{}])[0].get("message", {}).get("content", "")
                        parsed_candidate = self.extract_and_parse_json(raw_content)
                        if isinstance(parsed_candidate, dict):
                            parsed = parsed_candidate
                            break
                        last_err = f"Model {active_model} returned unparseable JSON"
                        break

                    except Exception as e:
                        last_err = f"Groq request error for {active_model}: {str(e)}"
                        transport_failed = True
                        will_retry = is_last_model and transport_try < max_retries
                        self._log_attempt(
                            log_context,
                            model=active_model,
                            stage=f"transport_gen_{gen_attempt}_try_{transport_try}",
                            http_status=None,
                            retry_decision="retry_exception" if will_retry else "cascade_next_model",
                            cooldown_duration=0.0,
                            validation_result="not_run",
                            fallback_decision="next_model" if not will_retry and not is_last_model else "none",
                            duration_ms=int((time.monotonic() - start_ts) * 1000),
                            final_status="retrying" if will_retry else "transport_error",
                        )
                        if not will_retry:
                            break
                        time.sleep(2.0)
                        continue

                if permanent_error:
                    return GroqGenerateResponse(
                        success=False,
                        model_used=active_model,
                        error=f"Groq API generation failed: {last_err}",
                    )

                # Never trigger controlled regeneration after HTTP 429 or transport exhaustion
                if rate_limited or transport_failed:
                    break

                if not parsed:
                    if gen_attempt == 1:
                        validation_feedback = f"Previous response was not valid JSON ({last_err}). Return valid JSON matching the exact schema."
                        continue
                    break

                dual = self.normalize_dual_output(
                    parsed, topic, active_cat, brand, user_constraints,
                    selection_mode=selection_mode, manual_template_id=manual_template_id
                )
                val_errors = self.validate_generated_output(
                    dual, parsed, topic, dual.detected_category, brand, user_constraints
                )

                if not val_errors:
                    legacy_data = self.format_legacy_post(dual, brand, topic, user_constraints)
                    self._log_attempt(
                        log_context,
                        model=active_model,
                        stage=f"validation_gen_{gen_attempt}",
                        http_status=200,
                        retry_decision="none",
                        cooldown_duration=0.0,
                        validation_result="passed",
                        fallback_decision="completed",
                        duration_ms=int((time.monotonic() - start_ts) * 1000),
                        final_status="success",
                    )
                    return GroqGenerateResponse(
                        success=True,
                        model_used=active_model,
                        data=legacy_data,
                        dual_output=dual
                    )

                last_err = "; ".join(val_errors)
                last_val_err = f"Groq output validation failed after controlled regeneration: {last_err}"
                validation_feedback = "\n".join(f"- {err}" for err in val_errors)
                self._log_attempt(
                    log_context,
                    model=active_model,
                    stage=f"validation_gen_{gen_attempt}",
                    http_status=200,
                    retry_decision="controlled_regeneration" if gen_attempt == 1 else "none",
                    cooldown_duration=0.0,
                    validation_result=f"failed: {last_err[:120]}",
                    fallback_decision="same_model_regen" if gen_attempt == 1 else ("next_model" if not is_last_model else "all_models_exhausted"),
                    duration_ms=int((time.monotonic() - start_ts) * 1000),
                    final_status="retrying" if gen_attempt == 1 else "validation_failed",
                )
                if gen_attempt == 1:
                    continue
                # Controlled regeneration failed on this model; cascade to next eligible model
                break

        if last_val_err and (not last_err or last_err in last_val_err):
            return GroqGenerateResponse(
                success=False,
                model_used=eligible_models[-1],
                error=last_val_err,
            )

        return GroqGenerateResponse(
            success=False,
            model_used=eligible_models[-1] if eligible_models else (candidate_models[0] if candidate_models else "qwen/qwen3.8-27b"),
            error=f"Groq API generation failed: {last_err}"
        )

backend_groq_service = BackendGroqService()
