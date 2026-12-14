# PostCraft AI (InfiniteTech AI Poster Studio)

A full-stack social media poster generation, content versioning, and multi-platform marketing studio built for InfiniteTech AI.

---

## 1. Overview & Key Features

- **Single Topic & Bulk Poster Generation**: Generate category-isolated poster copy and LinkedIn captions via Groq AI, then render high-resolution PNG/JPEG graphics directly in the browser or export ZIP batches from Excel workbooks.
- **4 Reusable Master Templates × 7 Supported Output Formats**: Dedicated HTML5 Canvas 2D rendering for Signature Marketing, Hiring & Jobs, AI Development Services, and Festival Greetings across all 7 social media formats.
- **Supported Output Formats**: Instagram Portrait (`1080×1350`), LinkedIn Portrait (`1080×1350`), Facebook Portrait (`1080×1350`), Instagram Story (`1080×1920`), X Landscape (`1200×675`), LinkedIn Landscape (`1200×627`), and Instagram Square (`1080×1080`).
- **Immutable Content Versioning & Review Workflow**: Persists generated content (`v1`), manual edits, AI regenerations, version restorations, review status transitions, and bulk batches to PostgreSQL via `/api/v2/*` with `localStorage` offline fallback.
- **Offline Stock Photo Library & AI Visuals**: Subject-aware local photo matching from `frontend/public/images_ai/` (`183` curated images) plus custom uploads and Pollinations AI image generation.
- **Multi-Platform Publishing**: Optional Google Business Profile OAuth 2.0 integration and scheduled publishing support (see [GOOGLE_BUSINESS_PROFILE_SETUP.md](docs/GOOGLE_BUSINESS_PROFILE_SETUP.md)).

---

## 2. Technology Stack

- **Frontend**: React 19, Vite 8, TailwindCSS 3, HTML5 Canvas 2D, `lucide-react`, `jszip`
- **Backend**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, `openpyxl` / `pandas`, `psycopg2`
- **ORM & Migrations**: SQLAlchemy 2.0 + Alembic
- **Database**: PostgreSQL (`ai_img`)
- **AI & Rendering**: Groq LLM API (`backend/app/services/groq/groq_service.py`), Pollinations AI, Chrome Headless HTML/CSS renderer (`engine/renderer.py`)

---

## 3. Current Root-Level Project Structure

```text
automate posting/
├── app.py                                   # Root ASGI entrypoint (delegates to backend.app.main:app)
├── README.md                                # Project documentation
├── assets/                                  # Server-side logos, thumbnails, illustrations, generated-images/
├── backend/                                 # FastAPI backend, SQLAlchemy ORM, Alembic, tests
│   ├── alembic.ini                          # Alembic configuration
│   ├── alembic/versions/                    # 0001_existing_baseline.py, 0002_content_versioning_and_reviews.py
│   ├── app/                                 # config/, db/, models/, repositories/, routers/, schemas/, services/, main.py
│   ├── database/                            # schema.sql, migrations/, backups/
│   ├── importer/                            # Read-only Excel-to-PostgreSQL importer
│   ├── tests/                               # Pytest regression & API test suite (64 tests)
│   ├── requirements.txt
│   └── .env.example
├── docs/                                    # Architecture, data dictionary, migration, and setup docs
├── engine/                                  # Chrome Headless HTML/CSS renderer & intent expansion service
├── frontend/                                # React 19 + Vite 8 studio
│   ├── public/                              # images_ai/ (183 stock photos), assets/illustrations/, logos
│   ├── src/
│   │   ├── components/                      # ContentEditor, ExcelBulkWorkflow, ImageControls, ImagePreview, PostCard, etc.
│   │   ├── components/posters/              # Master React poster preview components
│   │   ├── pages/                           # CreatePost, BulkGenerator, AutoPosting, MyPosts, BrandSettings, Settings
│   │   ├── services/                        # backendApi, groqService, imageRenderer, topicPhotoSelector, etc.
│   │   ├── services/renderers/              # Canvas 2D renderers (master + category renderers)
│   │   └── utils/                           # designTemplates, categories, localAiImages, textLayout, etc.
│   ├── package.json
│   └── vite.config.js
├── output_posters/                          # Saved/exported PNG & PDF poster outputs (mounted at /output_posters)
├── scripts/                                 # Reusable Python verification scripts
├── shared/                                  # Canonical PLATFORM_PRESETS & TEMPLATE_SPECS JSON/Python specs
├── static/                                  # Legacy vanilla HTML/JS/CSS studio (mounted at /static)
├── templates/                               # Jinja2 HTML templates for server-side Chrome rendering
├── tests/                                   # Standalone Node (.mjs) live Groq verification scripts
├── InfinitetechAI_*.xlsx                    # Master keyword, intent, and SEO source workbooks
├── PostCraft_10_Demo_Keywords_With_Platform.xlsx
└── PostCraft_Keyword_Bulk_Template.xlsx
```

---

## 4. Frontend Architecture

- **Framework**: React 19 + Vite 8 (`frontend/package.json`).
- **Template Architecture (`frontend/src/utils/designTemplates.js`)**: **4 reusable master templates × 7 supported output formats**, rendered via HTML5 Canvas 2D in `frontend/src/services/imageRenderer.js` and `frontend/src/services/renderers/`:
  1. **Signature Marketing** (`signature-orange-1080`)
  2. **Hiring & Jobs** (`hiring-master-1080`)
  3. **AI Development Services** (`services-fixed-1080`)
  4. **Festival Greetings** (`festival-universal-1080`)
- **Seven Supported Output Formats**:
  - Instagram Portrait (`1080×1350`)
  - LinkedIn Portrait (`1080×1350`)
  - Facebook Portrait (`1080×1350`)
  - Instagram Story (`1080×1920`)
  - X Landscape (`1200×675`)
  - LinkedIn Landscape (`1200×627`)
  - Instagram Square (`1080×1080`)
- **Local Stock Image Selection**: `frontend/src/services/topicPhotoSelector.js` + `frontend/src/utils/localAiImages.js` match subject/role keywords to `183` offline images under `frontend/public/images_ai/`.

---

## 5. Backend Architecture

- **FastAPI (`backend/app/main.py`)**: Serves REST endpoints (`/api/content/generate-groq`, `/api/excel/parse-keywords`, `/api/posters/*`, `/api/render`, `/api/pollinations/generate`, `/api/keywords`, `/api/clusters`), mounts `/assets`, `/output_posters`, and `/static`, and includes routers:
  - `backend/app/routers/content_v2.py` (`/api/v2/*`)
  - `backend/app/routers/google_business.py` (`/api/google/*`)
  - `backend/app/routers/publishing.py` (`/api/publishing/*`)
- **Groq LLM Integration (`backend/app/services/groq/groq_service.py`)**: Generates structured `poster_content` and `linkedin_caption` outputs with category-specific validation and isolation.
- **Excel Keyword Processing (`POST /api/excel/parse-keywords`)**: Parses `.xlsx` workbooks in memory and validates per-row `Platform` and `Size` values.
- **Pollinations Integration (`backend/app/services/pollinations/pollinations_service.py`)**: Generates optional AI visual assets saved to `assets/generated-images/`.
- **SQLAlchemy 2.0, PostgreSQL & Alembic**: `backend/app/db/session.py` and `backend/app/models/content_v2.py` manage ORM sessions and v2 tables; `backend/alembic/` contains `0001_existing_baseline.py` and `0002_content_versioning_and_reviews.py`.

---

## 6. Content Persistence (`/api/v2/*`)

`backend/app/routers/content_v2.py` persists editorial history in PostgreSQL:
- **Generated Content** (`POST /api/v2/contents`, `GET /api/v2/contents`, `GET /api/v2/contents/{content_id}`, `POST /api/v2/contents/{content_id}/archive`)
- **Immutable Content Versions** (`POST /api/v2/contents/{content_id}/versions`, `POST /api/v2/contents/{content_id}/restore/{version_number}`) — preserves initial AI output (`v1`), manual edits, and AI regenerations (`v2+`) without overwriting prior versions.
- **Reviews** (`POST /api/v2/contents/{content_id}/reviews`) — records reviewer decisions (`draft`, `pending_review`, `approved`, `rejected`, `revision_required`) linked to the exact reviewed `version_id`.
- **Bulk Generation Batches** (`POST /api/v2/batches`, `PATCH /api/v2/batches/{batch_id}`, `GET /api/v2/batches/{batch_id}`) — tracks Excel batch progress and retries.
- **Saved Posters** (`POST /api/v2/posters`, `GET /api/v2/posters`) — saves canvas PNGs to `output_posters/` and deduplicates repeated saves for the same `(content_id, version_id, dimensions)`.

---

## 7. Frontend-to-Backend Communication

In development, `frontend/vite.config.js` proxies API and asset requests from `http://127.0.0.1:5173` to FastAPI on `http://127.0.0.1:8000`:
- `/api/content`, `/api/excel`, `/api/posters`, `/api/v2`, `/api/keywords`, `/api/clusters`, `/api/render`, `/api/pollinations/generate`, `/api/google`, `/api/publishing`, `/api/upload-image`
- `/output_posters` and `/assets`

`frontend/src/services/backendApi.js` wraps `/api/v2/*` and legacy calls, with `localStorage` (`postcraft_saved_posts`) acting as an offline fallback when the backend is unavailable.

---

## 8. Installation & Prerequisites

- **Python**: 3.11+
- **Node.js & npm**: Node.js 18+ (tested with Vite 8 / React 19)
- **PostgreSQL**: Local PostgreSQL instance with database `ai_img`
- **Google Chrome** *(optional, for server-side headless HTML rendering via `engine/renderer.py`)*

Install dependencies:

```bash
# Backend Python dependencies (from project root)
pip install -r backend/requirements.txt

# Frontend Node dependencies
cd frontend
npm install
```

---

## 9. Environment Configuration (Variable Names Only)

Create `backend/.env` (see `backend/.env.example`) and `frontend/.env` with your local values. Never commit `.env` files or secrets.

- **Backend (`backend/.env`)**:
  - Database: `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGHOST`, `PGPORT`
  - Groq AI: `GROQ_API_KEY`, `GROQ_MODEL`
  - Pollinations AI: `POLLINATIONS_API_KEY`, `POLLINATIONS_BASE_URL`, `POLLINATIONS_DEFAULT_MODEL`
  - Headless Chrome: `CHROME_BIN`
  - Google Business Profile OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_OAUTH_SCOPES`, `PUBLIC_BASE_URL`, `FRONTEND_URL`
- **Frontend (`frontend/.env`)**:
  - `VITE_GROQ_MODEL`, `VITE_POLLINATIONS_API_KEY`, `VITE_POLLINATIONS_BASE_URL`

---

## 10. Database Setup & Migrations

1. Ensure local PostgreSQL is running and the `ai_img` database exists (initial schema in `backend/database/schema.sql`).
2. Run Alembic migrations from the `backend/` directory:

```bash
cd backend
alembic upgrade head
```

---

## 11. Backend Startup

Run Uvicorn from the **project root** (`/Users/pradeep/Desktop/automate posting`) so root `engine/`, `shared/`, and `templates/` resolve cleanly:

```bash
PYTHONPATH=. uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

Or using the root entrypoint:

```bash
python3 -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload
```

API documentation is available at **http://127.0.0.1:8000/docs**.

---

## 12. Frontend Startup

```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Open **http://127.0.0.1:5173** in your browser.

To build for production:

```bash
cd frontend
npm run build
```

---

## 13. Testing Instructions

> **Warning:** Existing backend tests in `backend/tests/` connect to the configured PostgreSQL `ai_img` database, and legacy poster/endpoint tests may insert rows into `ai_img` and write PNG files to `output_posters/`. **Do not run them against a production database or valuable unbacked-up data.**

Run the backend pytest suite from the project root:

```bash
PYTHONPATH=. pytest backend/tests/ -q
```

---

## 14. Excel Bulk Upload Format

Upload a `.xlsx` workbook containing a **`Master Intent`** worksheet:

- `PostCraft_10_Demo_Keywords_With_Platform.xlsx`: Columns A–H, including `Platform` and `Size`.
- `PostCraft_Keyword_Bulk_Template.xlsx`: Columns A–F, without `Platform` and `Size`.

| Column | Header | Purpose |
|---|---|---|
| A | `Keyword ID` | Unique row identifier preserved in outputs and CSV reports |
| B | `Original Keyword` | Raw topic / keyword |
| C | `Normalized Keyword` | Cleaned keyword |
| D | `Keyword Cluster` | Cluster / topic grouping |
| E | `Primary Intent (estimated)` | Search intent (`Commercial`, `Transactional`, etc.) |
| F | `Secondary Intent` | Marketing objective / content purpose |
| G | `Platform` | `Instagram`, `LinkedIn`, `Facebook`, or `X (Twitter)` |
| H | `Size` *(optional)* | Independent canvas size (`1080x1080`, `1080x1350`, `1080x1920`, `1200x675`, `1200x627`); falls back to platform default if blank |

---

## 15. Poster Export & Output Storage Locations

- **Browser Downloads**: Single posters download as PNG/JPEG directly from the Canvas 2D preview; Excel bulk batches export as a ZIP archive + CSV report.
- **Saved Posters (`output_posters/`)**: Server-persisted poster PNGs saved via `/api/v2/posters` or `/api/posters/save-canvas` are written to `output_posters/` and served at `/output_posters/<filename>`.
- **AI-Generated Visuals (`assets/generated-images/`)**: Images generated via Pollinations AI are stored in `assets/generated-images/` and served at `/assets/generated-images/<filename>`.
