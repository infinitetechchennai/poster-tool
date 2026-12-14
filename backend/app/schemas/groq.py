from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class PosterContent(BaseModel):
    eyebrow: Optional[str] = Field("", description="Top category or context banner (e.g. ENTERPRISE SERVICES)")
    headline: str = Field(..., description="High-impact visual headline (5-12 words)")
    section_heading: Optional[str] = Field(None, description="Dynamic uppercase section heading or question for services (e.g. 'WHAT CAN AI DO FOR YOUR BUSINESS?', 'WHAT CAN WE BUILD FOR YOUR BUSINESS?')")
    subheadline: Optional[str] = Field("", description="Supporting value proposition (8-18 words)")
    primary_subject: Optional[str] = Field(None, description="Clean underlying subject entity or topic")
    product_name: Optional[str] = Field(None, description="Concise product or tool name if supplied/established; otherwise null")
    key_message: Optional[str] = Field("", description="Single central message sentence (6-14 words)")
    secondary_message: Optional[str] = Field(None, description="Optional concise secondary takeaway, wish, or highlight (10-20 words)")
    description: Optional[str] = Field(None, description="Concise explanation of the subject or offering (15-25 words)")
    target_audience: Optional[str] = Field(None, description="Concise target audience if supported by the brief (e.g. Small Retailers)")
    features: Optional[List[Dict[str, str]]] = Field(default_factory=list, description="Structured feature cards (title + desc) ONLY if supported")
    key_points: Optional[List[str]] = Field(default_factory=list, description="Key takeaway bullet points for visual rendering")
    stages: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="Career progression stages ONLY when brief requests a roadmap/progression")
    highlight_metric: Optional[str] = Field(None, description="Verified metric or salary ONLY if user provided; otherwise null")
    badges: List[str] = Field(default_factory=list, description="Supported concise tags (2-4 words each)")
    call_to_action: Optional[str] = Field("", description="Concise visual CTA (2-5 words)")
    visual_concept: Optional[str] = Field("", description="Description of the conceptual composition")
    image_keyword: Optional[str] = Field(None, description="Semantic image keyword or category for local asset matching (never a filesystem path)")
    image_prompt: Optional[str] = Field("", description="Diffusion image prompt with strictly NO text, letters, or logos")

class LinkedInCaption(BaseModel):
    hook: str = Field(..., description="Compelling first line to stop the scroll and beat '...see more'")
    body: List[str] = Field(default_factory=list, description="2 to 4 concise paragraphs separated by whitespace")
    key_points: List[str] = Field(default_factory=list, description="Practical, realistic bullet points")
    call_to_action: Optional[str] = Field("", description="Conversational closing sentence")
    hashtags: List[str] = Field(default_factory=list, description="Relevant industry hashtags")

class GenerationMetadata(BaseModel):
    category: str = "knowledge"
    content_type: str = "knowledge"
    tone: str = "professional"
    target_audience: str = "business_decision_makers"
    extracted_subject: str = ""
    model_used: Optional[str] = None
    category_mismatch_recorded: Optional[str] = None
    provided_facts: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    validation_warnings: List[str] = Field(default_factory=list)

class DualOutputContract(BaseModel):
    category: str
    topic: str
    detected_category: str = "knowledge"
    selected_template_id: str = "signature-orange-1080"
    selection_reason: str = ""
    topic_intent: str = ""
    target_audience: str = ""
    content_type: str = "knowledge"
    confidence_score: float = 0.85
    selection_mode: str = "auto"
    interpreted_intent: str = ""
    extracted_subject: str = ""
    missing_information: List[str] = Field(default_factory=list)
    requires_clarification: bool = False
    clarification_question: Optional[str] = None
    platform: str = "linkedin"
    poster_content: Optional[PosterContent] = None
    linkedin_caption: Optional[LinkedInCaption] = None
    generation_metadata: Optional[GenerationMetadata] = None

class GroqGenerateRequest(BaseModel):
    topic: Optional[str] = Field(None, description="Input topic, job role, product name, or keyword")
    prompt: Optional[str] = Field(None, description="Natural language user prompt or brief")
    category: Optional[str] = Field(None, description="One of hiring, product, knowledge, services, festival, education, career-roadmap")
    selection_mode: str = Field("auto", description="'auto' for LLM-driven category & template selection, 'manual' for explicit user override")
    manual_template_id: Optional[str] = Field(None, description="Explicit template ID when selection_mode is 'manual'")
    brand: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Company branding details")
    is_headline: bool = Field(False, description="Whether the topic is already an approved headline")
    user_constraints: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Explicit user constraints (salary, experience, metric)")

class GroqGenerateResponse(BaseModel):
    success: bool
    requires_clarification: bool = False
    clarification_question: Optional[str] = None
    model_used: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    dual_output: Optional[DualOutputContract] = None
    error: Optional[str] = None

