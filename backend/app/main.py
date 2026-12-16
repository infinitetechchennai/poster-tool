import os
import uuid
import psycopg2
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query, Body, UploadFile, File, Form
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config.settings import settings
from shared.platform_presets import PLATFORM_PRESETS, get_preset
from shared.template_specs import TEMPLATE_SPECS, get_template_spec
from backend.app.schemas.posters import PosterContentContract, PosterRenderRequest
from backend.app.schemas.pollinations import PollinationsGenerateRequest, PollinationsResponse
from backend.app.services.pollinations.pollinations_service import pollinations_service
from backend.app.schemas.groq import GroqGenerateRequest, GroqGenerateResponse
from backend.app.services.groq.groq_service import backend_groq_service
from backend.app.routers.google_business import router as google_business_router
from backend.app.routers.publishing import router as publishing_router
from backend.app.routers.content_v2 import router as content_v2_router
from backend.app.services.publishing.scheduler_service import publishing_scheduler
from engine.intent_service import IntentExpansionService
from engine.renderer import PosterRenderer


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    publishing_scheduler.start()
    try:
        from backend.app.services.bulk_job_runner import resume_active_batches_on_startup
        resume_active_batches_on_startup()
    except Exception:
        pass
    try:
        yield
    finally:
        await publishing_scheduler.stop()


app = FastAPI(
    title="InfiniteTech AI Poster Studio",
    version=settings.VERSION,
    description="Professional, template-based marketing poster platform for InfiniteTech AI",
    lifespan=lifespan,
)

app.include_router(google_business_router)
app.include_router(publishing_router)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(content_v2_router)

intent_service = IntentExpansionService()
poster_renderer = PosterRenderer(
    templates_dir=settings.TEMPLATES_DIR,
    output_dir=settings.OUTPUT_DIR,
    assets_dir=settings.ASSETS_DIR
)

# -------------------------------------------------------------------------
# Template & Presets Catalog Endpoints
# -------------------------------------------------------------------------
@app.get("/api/templates")
def get_templates():
    """Returns the 5 fixed reusable social media templates."""
    return {"templates": [t.dict() for t in TEMPLATE_SPECS]}

@app.get("/api/presets")
def get_platform_presets():
    """Returns the 7 social media platform format presets."""
    return {"presets": [p.dict() for p in PLATFORM_PRESETS]}

# -------------------------------------------------------------------------
# Database & Keyword Intelligence Endpoints
# -------------------------------------------------------------------------
@app.get("/api/clusters")
def get_clusters():
    """Returns all clusters with commercial keyword counts."""
    conn = psycopg2.connect(**settings.db_config)
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT cluster_name, COUNT(*) as kw_count
            FROM v_commercial_keywords
            GROUP BY cluster_name
            ORDER BY kw_count DESC;
        """)
        rows = cur.fetchall()
        return {"clusters": [{"cluster_name": r[0], "keyword_count": r[1]} for r in rows]}
    finally:
        cur.close()
        conn.close()

@app.get("/api/keywords")
def get_keywords(
    search: Optional[str] = None,
    cluster: Optional[str] = None,
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0)
):
    """Returns commercial intent keywords from the CEO workbooks."""
    conn = psycopg2.connect(**settings.db_config)
    cur = conn.cursor()
    try:
        where_clauses = ["1=1"]
        params = []

        if search:
            where_clauses.append("(keyword_text ILIKE %s OR keyword_id ILIKE %s)")
            params.extend([f"%{search}%", f"%{search}%"])

        if cluster:
            where_clauses.append("cluster_name = %s")
            params.append(cluster)

        where_sql = " AND ".join(where_clauses)

        cur.execute(f"SELECT COUNT(*) FROM v_commercial_keywords WHERE {where_sql};", tuple(params))
        total = cur.fetchone()[0]

        query = f"""
            SELECT keyword_id, keyword_text, cluster_name, avg_monthly_searches,
                   commercial_intent_score, bid_low_range, bid_high_range,
                   primary_intent_estimated, searcher_persona, business_problem
            FROM v_commercial_keywords
            WHERE {where_sql}
            ORDER BY commercial_intent_score DESC, avg_monthly_searches DESC
            LIMIT %s OFFSET %s;
        """
        cur.execute(query, tuple(params + [limit, offset]))
        rows = cur.fetchall()

        keywords = [
            {
                "keyword_id": r[0],
                "keyword_text": r[1],
                "cluster_name": r[2],
                "avg_monthly_searches": r[3],
                "commercial_intent_score": float(r[4]) if r[4] else 0.0,
                "bid_low_range": float(r[5]) if r[5] else None,
                "bid_high_range": float(r[6]) if r[6] else None,
                "primary_intent_estimated": r[7],
                "searcher_persona": r[8],
                "business_problem": r[9]
            }
            for r in rows
        ]
        return {"total": total, "keywords": keywords, "limit": limit, "offset": offset}
    finally:
        cur.close()
        conn.close()

@app.get("/api/keywords/{keyword_id}/intents")
def get_or_expand_intents(keyword_id: str):
    """Retrieves or expands 20+ search intents for the keyword."""
    result = intent_service.expand_keyword_intents(keyword_id)
    return {
        "keyword_id": keyword_id,
        "total_intents": len(result.intents),
        "intents": [i.dict() for i in result.intents]
    }

# -------------------------------------------------------------------------
# Pollinations AI Image Generation Endpoints
# -------------------------------------------------------------------------
@app.get("/api/pollinations/models")
def get_pollinations_models():
    """Lists available image generation models from Pollinations with pricing estimates."""
    models = pollinations_service.get_models()
    return {"models": [m.dict() for m in models]}

@app.post("/api/pollinations/generate")
def generate_ai_image(req: PollinationsGenerateRequest):
    """Generates an image via Pollinations AI without baked-in text."""
    # Ensure composition prompt is built if not provided in detail
    prompt = req.prompt
    if req.template_id and len(prompt) < 80:
        prompt = pollinations_service.build_composition_prompt(
            topic=prompt,
            template_id=req.template_id,
            aspect_ratio=req.aspect_ratio or "4:5"
        )

    res = pollinations_service.generate_image(
        prompt=prompt,
        model=req.model,
        width=req.width or 1024,
        height=req.height or 1024,
        seed=req.seed
    )
    return res.dict()

# -------------------------------------------------------------------------
# Groq AI B2B Content Generation Endpoints (Server-Side Secure)
# -------------------------------------------------------------------------
@app.post("/api/content/generate-groq", response_model=GroqGenerateResponse)
def generate_content_with_groq(req: GroqGenerateRequest):
    """
    Secure server-side Groq AI content generation for B2B LinkedIn.
    Protects API keys from client exposure.
    Produces structured Dual-Output (poster_content + linkedin_caption)
    and backward-compatible legacy fields.
    """
    input_topic = (req.topic or req.prompt or "").strip()
    res = backend_groq_service.generate(
        topic=input_topic,
        category=req.category,
        brand=req.brand,
        is_headline=req.is_headline,
        user_constraints=req.user_constraints,
        selection_mode=req.selection_mode,
        manual_template_id=req.manual_template_id
    )
    kw_ctx = (req.user_constraints or {}).get("keyword_context")
    if isinstance(kw_ctx, dict) and isinstance(res, dict) and isinstance(res.get("data"), dict):
        d = res["data"]
        d["keyword_id"] = kw_ctx.get("keyword_id", "")
        d["original_keyword"] = kw_ctx.get("original_keyword") or d.get("original_keyword", "")
        d["keyword_cluster"] = kw_ctx.get("keyword_cluster", "")
        d["search_intent"] = d.get("topic_intent", "")
        d["marketing_objective"] = d.get("content_purpose") or d.get("topic_intent", "")
        d["recommended_template_id"] = d.get("selected_template_id", "")
    return res


PLATFORM_DIMENSIONS = {
    "instagram": {"platform": "Instagram", "format_id": "instagram-square", "width": 1080, "height": 1080},
    "linkedin": {"platform": "LinkedIn", "format_id": "linkedin-landscape", "width": 1200, "height": 627},
    "facebook": {"platform": "Facebook", "format_id": "facebook-portrait", "width": 1080, "height": 1350},
    "x (twitter)": {"platform": "X (Twitter)", "format_id": "x-landscape", "width": 1200, "height": 675},
}

PLATFORM_ALIASES = {
    "instagram": "instagram",
    "ig": "instagram",
    "linkedin": "linkedin",
    "li": "linkedin",
    "facebook": "facebook",
    "fb": "facebook",
    "x (twitter)": "x (twitter)",
    "x": "x (twitter)",
    "twitter": "x (twitter)",
    "x/twitter": "x (twitter)",
}

EXCEL_SIZE_SPECS = {
    "1080x1080": {"label": "Instagram Square (1080x1080)", "width": 1080, "height": 1080, "default_format_id": "instagram-square"},
    "1080x1350": {"label": "Portrait (1080x1350)", "width": 1080, "height": 1350, "default_format_id": "instagram-portrait"},
    "1080x1920": {"label": "Instagram Story (1080x1920)", "width": 1080, "height": 1920, "default_format_id": "instagram-story"},
    "1200x675": {"label": "X Landscape (1200x675)", "width": 1200, "height": 675, "default_format_id": "x-landscape"},
    "1200x627": {"label": "LinkedIn Landscape (1200x627)", "width": 1200, "height": 627, "default_format_id": "linkedin-landscape"},
}

EXCEL_SIZE_ALIASES = {
    "1080x1080": "1080x1080",
    "1080×1080": "1080x1080",
    "instagram square": "1080x1080",
    "instagram square: 1080x1080": "1080x1080",
    "instagram square (1080x1080)": "1080x1080",
    "square": "1080x1080",
    "1080x1350": "1080x1350",
    "1080×1350": "1080x1350",
    "portrait": "1080x1350",
    "portrait: 1080x1350": "1080x1350",
    "portrait (1080x1350)": "1080x1350",
    "instagram portrait": "1080x1350",
    "linkedin portrait": "1080x1350",
    "facebook portrait": "1080x1350",
    "1080x1920": "1080x1920",
    "1080×1920": "1080x1920",
    "instagram story": "1080x1920",
    "instagram story: 1080x1920": "1080x1920",
    "instagram story (1080x1920)": "1080x1920",
    "story": "1080x1920",
    "1200x675": "1200x675",
    "1200×675": "1200x675",
    "x landscape": "1200x675",
    "x landscape: 1200x675": "1200x675",
    "x landscape (1200x675)": "1200x675",
    "1200x627": "1200x627",
    "1200×627": "1200x627",
    "linkedin landscape": "1200x627",
    "linkedin landscape: 1200x627": "1200x627",
    "linkedin landscape (1200x627)": "1200x627",
}


def _normalize_size_token(raw_size: str) -> str:
    s = " ".join(str(raw_size or "").strip().lower().split())
    s = s.replace(" × ", "x").replace(" x ", "x").replace("×", "x")
    return s


def resolve_excel_size(raw_size: str, platform_info: dict) -> dict:
    """
    Validate and normalize an Excel Size cell independently of Platform.
    When Size is missing/blank, preserves backward compatibility by falling back
    to the platform's default dimensions.
    """
    cleaned = str(raw_size or "").strip()
    if not cleaned:
        return {
            "size": "",
            "size_valid": True,
            "size_error": "",
            "size_source": "platform_default",
            "format_id": platform_info.get("format_id"),
            "target_width": platform_info.get("target_width"),
            "target_height": platform_info.get("target_height"),
        }

    norm = _normalize_size_token(cleaned)
    canonical = EXCEL_SIZE_ALIASES.get(norm)
    if not canonical or canonical not in EXCEL_SIZE_SPECS:
        return {
            "size": cleaned,
            "size_valid": False,
            "size_error": (
                f"Invalid Size '{cleaned}'. Supported: 1080x1080, 1080x1350, "
                "1080x1920, 1200x675, 1200x627."
            ),
            "size_source": "invalid",
            "format_id": None,
            "target_width": None,
            "target_height": None,
        }

    spec = EXCEL_SIZE_SPECS[canonical]
    return {
        "size": canonical,
        "size_valid": True,
        "size_error": "",
        "size_source": "size_column",
        "format_id": spec["default_format_id"],
        "target_width": spec["width"],
        "target_height": spec["height"],
    }


def resolve_excel_platform(raw_platform: str) -> dict:
    """Validate and normalize an Excel Platform cell into canonical platform and target dimensions."""
    cleaned = str(raw_platform or "").strip()
    if not cleaned:
        return {
            "platform": "",
            "platform_valid": False,
            "platform_error": "Missing Platform value. Supported: Instagram, LinkedIn, Facebook, X (Twitter).",
            "format_id": None,
            "target_width": None,
            "target_height": None,
        }
    canonical_key = PLATFORM_ALIASES.get(cleaned.lower())
    if not canonical_key or canonical_key not in PLATFORM_DIMENSIONS:
        return {
            "platform": cleaned,
            "platform_valid": False,
            "platform_error": f"Invalid Platform '{cleaned}'. Supported: Instagram, LinkedIn, Facebook, X (Twitter).",
            "format_id": None,
            "target_width": None,
            "target_height": None,
        }
    spec = PLATFORM_DIMENSIONS[canonical_key]
    return {
        "platform": spec["platform"],
        "platform_valid": True,
        "platform_error": "",
        "format_id": spec["format_id"],
        "target_width": spec["width"],
        "target_height": spec["height"],
    }


@app.post("/api/excel/parse-keywords")
async def parse_excel_keywords(
    file: UploadFile = File(...),
    sheet_name: Optional[str] = Form(None)
):
    """
    Parses an uploaded Excel workbook (.xlsx) in memory without modifying the source file.
    Extracts Keyword ID (A), Original Keyword (B), Normalized Keyword (C), Keyword Cluster (D),
    Primary Intent (E), Secondary Intent (F), and Platform (G).
    """
    import io
    import openpyxl

    filename = (file.filename or "").lower()
    if not filename.endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="Please upload a valid .xlsx Excel workbook.")

    content = await file.read()
    try:
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=False, data_only=True)
    except Exception as ex:
        raise HTTPException(status_code=400, detail=f"Failed to read Excel workbook: {ex}")

    sheets = wb.sheetnames
    if not sheets:
        raise HTTPException(status_code=400, detail="Workbook contains no worksheets.")

    active_sheet = sheet_name if (sheet_name and sheet_name in sheets) else ("Master Intent" if "Master Intent" in sheets else sheets[0])
    ws = wb[active_sheet]

    # Map header columns (row 1) case-insensitively with A-F positional fallbacks
    header_row = [str(c.value or "").strip() for c in ws[1]]
    def find_col(patterns, default_idx):
        for idx, h in enumerate(header_row):
            low = h.lower()
            if any(p in low for p in patterns):
                return idx
        return default_idx

    idx_id = find_col(["keyword id"], 0)
    idx_orig = find_col(["original keyword"], 1)
    idx_norm = find_col(["normalized keyword"], 2)
    idx_clus = find_col(["keyword cluster", "cluster"], 3)
    idx_p_int = find_col(["primary intent"], 4)
    idx_s_int = find_col(["secondary intent"], 5)
    idx_platform = find_col(["platform"], 6)
    idx_size = find_col(["size"], None)

    rows = []
    hidden_count = 0
    for r_num in range(2, ws.max_row + 1):
        max_col = max(7, len(header_row), (idx_size + 1) if idx_size is not None else 7)
        vals = [ws.cell(row=r_num, column=c).value for c in range(1, max_col + 1)]
        def cell_str(i):
            if i is None:
                return ""
            v = vals[i] if i < len(vals) else None
            return str(v).strip() if v is not None else ""

        orig_kw = cell_str(idx_orig)
        norm_kw = cell_str(idx_norm)
        clus_kw = cell_str(idx_clus)
        # Skip rows where all three essential keyword fields are empty
        if not orig_kw and not norm_kw and not clus_kw:
            continue

        kw_id = cell_str(idx_id) or f"ROW{r_num}"
        p_int = cell_str(idx_p_int)
        s_int = cell_str(idx_s_int)
        platform_info = resolve_excel_platform(cell_str(idx_platform))
        size_info = resolve_excel_size(cell_str(idx_size), platform_info)
        is_hidden = bool(ws.row_dimensions[r_num].hidden)
        if is_hidden:
            hidden_count += 1

        is_commercial = any(t in p_int.lower() for t in ("transactional", "commercial investigation"))
        rows.append({
            "row_number": r_num,
            "keyword_id": kw_id,
            "original_keyword": orig_kw,
            "normalized_keyword": norm_kw,
            "keyword_cluster": clus_kw,
            "primary_intent": p_int,
            "secondary_intent": s_int,
            **platform_info,
            **size_info,
            "excel_visible": not is_hidden,
            "is_commercial_filtered": is_commercial,
        })

    visible_count = sum(1 for r in rows if r["excel_visible"])
    invalid_platform_count = sum(1 for r in rows if not r["platform_valid"])
    invalid_size_count = sum(1 for r in rows if not r["size_valid"])
    return {
        "success": True,
        "sheet_name": active_sheet,
        "available_sheets": sheets,
        "total_rows": len(rows),
        "visible_rows": visible_count,
        "hidden_rows": hidden_count,
        "invalid_platform_count": invalid_platform_count,
        "invalid_size_count": invalid_size_count,
        "rows": rows,
    }
    commercial_count = sum(1 for r in rows if r["is_commercial_filtered"])
    invalid_platform_count = sum(1 for r in rows if not r["platform_valid"])
    return {
        "success": True,
        "filename": file.filename,
        "sheets": sheets,
        "active_sheet": active_sheet,
        "total_rows": len(rows),
        "visible_rows": visible_count,
        "hidden_rows": hidden_count,
        "commercial_filtered_count": commercial_count,
        "invalid_platform_count": invalid_platform_count,
        "rows": rows,
    }

@app.post("/api/upload-image")
async def upload_custom_image(file: UploadFile = File(...)):
    """Allows uploading a custom image asset."""
    file_ext = os.path.splitext(file.filename)[1].lower() or ".jpg"
    filename = f"upload_{uuid.uuid4().hex[:12]}{file_ext}"
    filepath = os.path.join(settings.GENERATED_IMAGES_DIR, filename)

    contents = await file.read()
    with open(filepath, "wb") as f:
        f.write(contents)

    return {
        "status": "uploaded_success",
        "image_url": f"/assets/generated-images/{filename}",
        "local_image_path": filepath
    }

# -------------------------------------------------------------------------
# Rendering & Preview Endpoints
# -------------------------------------------------------------------------
@app.post("/api/preview")
def preview_poster(req: PosterRenderRequest):
    """Renders HTML for live responsive preview in the canvas iframe."""
    bullets = req.bullet_points
    if len(bullets) < 3:
        bullets = bullets + ["Enterprise Scalability & Reliability", "Seamless Infrastructure Integration"][:3 - len(bullets)]
    elif len(bullets) > 5:
        bullets = bullets[:5]

    # Resolve preset dimensions if preset ID provided
    aspect_ratio = req.aspect_ratio
    preset = get_preset(req.platform_preset_id) if req.platform_preset_id else None
    if preset:
        aspect_ratio = preset.aspect_ratio

    contract = PosterContentContract(
        keyword_id=req.keyword_id or "KW00001",
        intent_id=req.intent_id or str(uuid.uuid4()),
        intent_phrase=req.title,
        intent_category="Commercial Investigation",
        audience_need=req.description,
        buying_stage="Consideration",
        marketing_angle="Enterprise Transformation",
        header=req.header,
        title=req.title,
        description=req.description,
        bullet_points=bullets,
        call_to_action=req.call_to_action,
        image_prompt="Professional enterprise visual",
        template_id=req.template_id,
        aspect_ratio=aspect_ratio,
        platform_preset_id=req.platform_preset_id,
        custom_width=preset.width if preset else None,
        custom_height=preset.height if preset else None,
        seo_alt_text=f"InfiniteTech AI - {req.title}",
        campaign_label=req.campaign_label,
        hero_image_path=req.hero_image_data_uri
    )

    try:
        html_content, w, h = poster_renderer._render_html(contract)
        return HTMLResponse(content=html_content, status_code=200)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate preview: {str(e)}")

@app.post("/api/render")
def render_poster_png(req: PosterRenderRequest):
    """Triggers deterministic headless Chrome rendering and generates high-res PNG."""
    bullets = req.bullet_points
    if len(bullets) < 3:
        bullets = bullets + ["Enterprise Scalability & Reliability", "Seamless Infrastructure Integration"][:3 - len(bullets)]
    elif len(bullets) > 5:
        bullets = bullets[:5]

    aspect_ratio = req.aspect_ratio
    preset = get_preset(req.platform_preset_id) if req.platform_preset_id else None
    if preset:
        aspect_ratio = preset.aspect_ratio

    contract = PosterContentContract(
        keyword_id=req.keyword_id or "KW00001",
        intent_id=req.intent_id or str(uuid.uuid4()),
        intent_phrase=req.title,
        intent_category="Commercial Investigation",
        audience_need=req.description,
        buying_stage="Consideration",
        marketing_angle="Enterprise Transformation",
        header=req.header,
        title=req.title,
        description=req.description,
        bullet_points=bullets,
        call_to_action=req.call_to_action,
        image_prompt="Professional enterprise visual",
        template_id=req.template_id,
        aspect_ratio=aspect_ratio,
        platform_preset_id=req.platform_preset_id,
        custom_width=preset.width if preset else None,
        custom_height=preset.height if preset else None,
        seo_alt_text=f"InfiniteTech AI - {req.title}",
        campaign_label=req.campaign_label,
        hero_image_path=req.hero_image_data_uri
    )

    try:
        render_result = poster_renderer.render_poster(contract)
        return {
            "status": "success",
            "poster_id": render_result["poster_id"],
            "filename": render_result["filename"],
            "dimensions": render_result["dimensions"],
            "aspect_ratio": render_result["aspect_ratio"],
            "file_size_bytes": render_result["file_size_bytes"],
            "download_url": f"/output_posters/{render_result['filename']}"
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to render poster: {str(e)}")

# -------------------------------------------------------------------------
# Poster Persistence Endpoints (PostgreSQL)
# -------------------------------------------------------------------------
@app.get("/api/posters")
def get_saved_posters(limit: int = 50):
    """Retrieve saved poster designs directly from PostgreSQL."""
    conn = psycopg2.connect(**settings.db_config)
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT 
                p.poster_id, p.rendered_at, p.output_path, p.dimensions_width, p.dimensions_height,
                pc.title, pc.header, pc.description, pc.template_id, pc.aspect_ratio,
                pc.call_to_action, pc.keyword_id
            FROM posters p
            JOIN poster_content pc ON p.poster_content_id = pc.poster_content_id
            ORDER BY p.rendered_at DESC
            LIMIT %s;
        """, (limit,))
        rows = cur.fetchall()
        posters_list = []
        for r in rows:
            raw_path = r[2] or ""
            norm_path = raw_path
            if raw_path and "output_posters/" in raw_path and not raw_path.startswith("/output_posters/"):
                norm_path = "/output_posters/" + raw_path.split("output_posters/", 1)[1].lstrip("/")
            posters_list.append({
                "poster_id": str(r[0]),
                "rendered_at": r[1].isoformat() if r[1] else None,
                "output_path": norm_path,
                "width": r[3],
                "height": r[4],
                "title": r[5],
                "header": r[6],
                "description": r[7],
                "template_id": r[8],
                "aspect_ratio": r[9],
                "call_to_action": r[10],
                "keyword_id": r[11]
            })
        return {"total": len(posters_list), "posters": posters_list}
    finally:
        cur.close()
        conn.close()

@app.post("/api/posters/save-canvas")
def save_canvas_poster(payload: Dict[str, Any] = Body(...)):
    """Saves a canvas poster design and export PNG directly into PostgreSQL."""
    import base64
    from psycopg2.extras import Json

    headline = payload.get("headline") or payload.get("title") or "Enterprise Poster"
    header = payload.get("header") or payload.get("headlinePrefix") or "INFINITETECH AI"
    desc = payload.get("description") or payload.get("tagline") or ""
    bullets = payload.get("keyPoints") or payload.get("requirements") or []
    cta = payload.get("cta") or "Contact InfiniteTech AI"
    template_id = payload.get("styleId") or payload.get("template_id") or "hiring-01"
    aspect_ratio = payload.get("formatId") or payload.get("aspect_ratio") or "1:1"
    data_url = payload.get("dataUrl") or payload.get("data_url") or ""
    kw_id = payload.get("keywordId") or payload.get("keyword_id")

    poster_content_id = str(uuid.uuid4())
    poster_id = str(uuid.uuid4())

    # Save PNG file to output_posters directory if dataUrl provided
    filename = f"canvas_export_{uuid.uuid4().hex[:10]}.png"
    file_path = os.path.join(settings.OUTPUT_DIR, filename)
    web_path = f"/output_posters/{filename}"

    if data_url and "base64," in data_url:
        try:
            b64_data = data_url.split("base64,")[1]
            img_bytes = base64.b64decode(b64_data)
            with open(file_path, "wb") as f_out:
                f_out.write(img_bytes)
        except Exception as img_err:
            print("Could not save canvas export PNG file:", img_err)

    conn = psycopg2.connect(**settings.db_config)
    cur = conn.cursor()
    try:
        # Resolve a valid intent_id from generated_intents to satisfy foreign key
        cur.execute("SELECT intent_id FROM generated_intents LIMIT 1;")
        intent_row = cur.fetchone()
        intent_id = str(intent_row[0]) if intent_row else str(uuid.uuid4())

        # If keyword_id is provided, verify it exists in keywords table
        valid_kw = None
        if kw_id:
            cur.execute("SELECT keyword_id FROM keywords WHERE keyword_id = %s LIMIT 1;", (kw_id,))
            if cur.fetchone():
                valid_kw = kw_id

        # Insert poster_content
        cur.execute("""
            INSERT INTO poster_content (
                poster_content_id, intent_id, keyword_id, header, title, description,
                bullet_points, call_to_action, template_id, visual_style, aspect_ratio,
                validation_status, human_approval_status, created_at
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'canvas_web', %s, 'passed', 'approved', NOW());
        """, (
            poster_content_id, intent_id, valid_kw, header, headline, desc,
            Json(bullets[:5]), cta, template_id, aspect_ratio
        ))

        # Insert posters
        cur.execute("""
            INSERT INTO posters (
                poster_id, poster_content_id, dimensions_width, dimensions_height,
                rendered_at, render_engine, output_format, output_path
            ) VALUES (%s, %s, 1200, 1200, NOW(), 'canvas_web', 'png', %s);
        """, (poster_id, poster_content_id, web_path))

        conn.commit()
        return {
            "status": "success",
            "poster_id": poster_id,
            "output_path": web_path,
            "title": headline
        }
    except Exception as db_err:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database save error: {str(db_err)}")
    finally:
        cur.close()
        conn.close()

@app.delete("/api/posters/{poster_id}")
def delete_saved_poster(poster_id: str):
    """Deletes a saved poster and its content record from PostgreSQL."""
    conn = psycopg2.connect(**settings.db_config)
    cur = conn.cursor()
    try:
        cur.execute("SELECT poster_content_id, output_path FROM posters WHERE poster_id = %s;", (poster_id,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Poster not found in database")
        pc_id, out_path = row[0], row[1]

        # Delete from posters then poster_content
        cur.execute("DELETE FROM posters WHERE poster_id = %s;", (poster_id,))
        if pc_id:
            cur.execute("DELETE FROM poster_content WHERE poster_content_id = %s;", (pc_id,))

        # Try removing local image file if present
        if out_path:
            clean_name = os.path.basename(out_path)
            local_target = os.path.join(settings.OUTPUT_DIR, clean_name)
            if os.path.exists(local_target):
                try:
                    os.remove(local_target)
                except OSError:
                    pass

        conn.commit()
        return {"status": "deleted", "poster_id": poster_id}
    finally:
        cur.close()
        conn.close()


# Static Mounts
os.makedirs(settings.ASSETS_DIR, exist_ok=True)
os.makedirs(settings.GENERATED_IMAGES_DIR, exist_ok=True)
os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
_static_dir = os.path.join(settings.BASE_DIR, "static")
os.makedirs(_static_dir, exist_ok=True)

app.mount("/assets", StaticFiles(directory=settings.ASSETS_DIR), name="assets")
app.mount("/output_posters", StaticFiles(directory=settings.OUTPUT_DIR), name="output_posters")
app.mount("/static", StaticFiles(directory=_static_dir, html=True), name="static")

_images_ai_dir = os.path.join(_static_dir, "images_ai")
if os.path.isdir(_images_ai_dir):
    app.mount("/images_ai", StaticFiles(directory=_images_ai_dir), name="images_ai")


@app.get("/favicon.svg")
def get_favicon():
    """Serve frontend favicon when built into static directory."""
    fav_file = os.path.join(_static_dir, "favicon.svg")
    if os.path.exists(fav_file):
        return FileResponse(fav_file, media_type="image/svg+xml")
    raise HTTPException(status_code=404, detail="Favicon not found")


@app.get("/logo.png")
def get_logo():
    """Serve official InfiniteTech AI logo asset."""
    logo_file = os.path.join(settings.BASE_DIR, "logo.png")
    if not os.path.exists(logo_file):
        logo_file = os.path.join(settings.ASSETS_DIR, "logo.png")
    return FileResponse(logo_file, media_type="image/png")

@app.get("/")
def read_root():
    """Serve main web application."""
    index_file = os.path.join(settings.BASE_DIR, "static", "index.html")
    return FileResponse(index_file)


@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    """Serve SPA index.html for non-API frontend routes so direct URL refresh works."""
    if full_path.startswith(("api/", "assets/", "output_posters/", "static/", "images_ai/")):
        raise HTTPException(status_code=404, detail="Not found")
    index_file = os.path.join(settings.BASE_DIR, "static", "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="Not found")
