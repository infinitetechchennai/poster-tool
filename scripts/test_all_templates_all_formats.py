#!/usr/bin/env python3
"""
Automated Poster Generation & Export Test Suite
Tests all 4 registered master templates across all 7 supported social media formats (28 combinations)
using the live PostCraft AI rendering and PNG export pipeline.
"""

import csv
import json
import logging
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_URL = os.environ.get("POSTCRAFT_FRONTEND_URL", "http://127.0.0.1:5173")
OUTPUT_ROOT = ROOT_DIR / "test_outputs" / "all_templates_all_formats"
REPORT_DIR = OUTPUT_ROOT / "test_report"
MAX_RETRIES = 2

TEMPLATES = [
    {
        "id": "hiring-master-1080",
        "name": "Hiring Master",
        "folder": "hiring_master",
        "post": {
            "category": "hiring",
            "topic": "AI/ML Engineer Recruitment",
            "headline": "AI / ML Engineer",
            "description": "Join our applied AI team to design, train, and deploy production machine learning models and LLM workflows.",
            "experience": "2-4 Years",
            "location": "Chennai / Hybrid",
            "employment_type": "Full-Time",
            "required_skills": [
                "Python & PyTorch",
                "LLM Fine-Tuning & RAG",
                "MLOps & FastAPI Deployment",
                "Vector Databases & SQL",
                "Model Evaluation & Monitoring",
            ],
            "hr_email": "hr@infinitetechai.com",
            "cta": "APPLY NOW",
        },
    },
    {
        "id": "services-fixed-1080",
        "name": "Services Fixed",
        "folder": "services_fixed",
        "post": {
            "category": "services",
            "topic": "AI automation and software development services",
            "headline": "AI Automation & Software Development Services",
            "sectionHeading": "WHAT WE OFFER",
            "points": [
                "Custom AI & LLM application engineering",
                "Intelligent workflow automation systems",
                "Predictive analytics & data pipelines",
                "Enterprise cloud deployment & support",
            ],
            "cta": "GET A FREE QUOTE",
            "tagline": "Build intelligent software that scales with your business.",
        },
    },
    {
        "id": "signature-orange-1080",
        "name": "Signature Orange",
        "folder": "signature_orange",
        "post": {
            "category": "knowledge",
            "topic": "Technology & Business Insights",
            "headline": "Enterprise AI & Data Architecture Insights",
            "description": "Transform fragmented operational data into governed, real-time intelligence that powers faster executive decisions.",
            "points": [
                "Unified data lakehouse & ETL pipelines",
                "Real-time KPI & revenue forecasting",
                "Automated anomaly detection & alerts",
                "Governed self-service BI for teams",
            ],
            "cta": "Explore Insights",
            "secondaryMessage": "Turn complex enterprise data into confident decisions faster.",
            "poster_content": {
                "badges": ["Data Governance", "Real-Time BI", "AI Ready"],
            },
        },
    },
    {
        "id": "festival-universal-1080",
        "name": "Festival Universal",
        "folder": "festival_universal",
        "post": {
            "category": "festival",
            "topic": "Pongal",
            "headline": "Warm Wishes for a Joyful Pongal",
            "description": "InfiniteTech AI extends heartfelt Pongal greetings, hoping this harvest season fills your homes with joy, health, and prosperity.",
            "points": [
                "Savor traditional sweet rice and sugarcane",
                "Celebrate new beginnings with family and friends",
                "Embrace gratitude for nature's bounty",
            ],
            "cta": "Share Your Pongal Joy",
            "secondaryMessage": "Wishing you abundant blessings and a fruitful year ahead.",
        },
    },
]

FORMATS = [
    {
        "id": "instagram-portrait",
        "name": "Instagram Portrait",
        "filename": "instagram_portrait.png",
        "expected_width": 1080,
        "expected_height": 1350,
    },
    {
        "id": "linkedin-portrait",
        "name": "LinkedIn Portrait",
        "filename": "linkedin_portrait.png",
        "expected_width": 1080,
        "expected_height": 1350,
    },
    {
        "id": "facebook-portrait",
        "name": "Facebook Portrait",
        "filename": "facebook_portrait.png",
        "expected_width": 1080,
        "expected_height": 1350,
    },
    {
        "id": "instagram-story",
        "name": "Instagram Story",
        "filename": "instagram_story.png",
        "expected_width": 1080,
        "expected_height": 1920,
    },
    {
        "id": "x-landscape",
        "name": "X Landscape",
        "filename": "x_landscape.png",
        "expected_width": 1200,
        "expected_height": 675,
    },
    {
        "id": "linkedin-landscape",
        "name": "LinkedIn Landscape",
        "filename": "linkedin_landscape.png",
        "expected_width": 1200,
        "expected_height": 627,
    },
    {
        "id": "instagram-square",
        "name": "Instagram Square",
        "filename": "instagram_square.png",
        "expected_width": 1080,
        "expected_height": 1080,
    },
]

BRAND_CONFIG = {
    "companyName": "InfiniteTech AI",
    "phone": "+91-9884777171",
    "websiteUrl": "www.infinitetechai.com",
    "logoUrl": "/logo.png",
    "hrEmail": "hr@infinitetechai.com",
}


def setup_logging() -> logging.Logger:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    log_path = REPORT_DIR / "execution.log"
    logger = logging.getLogger("all_templates_all_formats")
    logger.setLevel(logging.INFO)
    logger.handlers.clear()

    fmt = logging.Formatter("%(asctime)s [%(levelname)s] %(message)s")
    fh = logging.FileHandler(log_path, mode="w", encoding="utf-8")
    fh.setFormatter(fmt)
    sh = logging.StreamHandler(sys.stdout)
    sh.setFormatter(fmt)
    logger.addHandler(fh)
    logger.addHandler(sh)
    return logger


def validate_exported_png(file_path: Path, expected_w: int, expected_h: int) -> dict:
    """Independently validates the downloaded PNG file using Pillow."""
    checks = {
        "exists": file_path.exists(),
        "size_bytes": file_path.stat().st_size if file_path.exists() else 0,
        "valid_png": False,
        "actual_width": None,
        "actual_height": None,
        "dimensions_match": False,
        "not_blank_or_transparent": False,
        "error": None,
    }
    if not checks["exists"] or checks["size_bytes"] <= 0:
        checks["error"] = "Exported PNG missing or empty."
        return checks

    try:
        with Image.open(file_path) as im:
            im.verify()
        with Image.open(file_path) as im:
            checks["valid_png"] = im.format == "PNG"
            w, h = im.size
            checks["actual_width"] = w
            checks["actual_height"] = h
            checks["dimensions_match"] = (w == expected_w and h == expected_h)

            rgba = im.convert("RGBA")
            stat = ImageStat.Stat(rgba)
            alpha_max = stat.extrema[3][1]
            rgb_stddev_sum = sum(stat.stddev[:3])
            checks["not_blank_or_transparent"] = alpha_max > 0 and rgb_stddev_sum > 1.0
    except Exception as exc:
        checks["error"] = f"Pillow validation error: {exc}"

    return checks


def run_suite() -> int:
    start_ts = time.time()
    logger = setup_logging()
    logger.info("Starting 4x7 Automated Poster Generation & Export Test Suite")
    logger.info("Frontend URL: %s", FRONTEND_URL)
    logger.info("Output Root: %s", OUTPUT_ROOT)

    results = []
    passed_count = 0
    failed_count = 0
    dimension_failures = 0

    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(accept_downloads=True)
        page = context.new_page()

        try:
            page.goto(FRONTEND_URL, wait_until="networkidle", timeout=30000)
        except Exception as exc:
            logger.error("Failed to connect to %s: %s", FRONTEND_URL, exc)
            browser.close()
            return 2

        # Verify registered format dimensions in the live app
        registered_dims = page.evaluate(
            """async () => {
                const dt = await import('/src/utils/designTemplates.js');
                return dt.IMAGE_DIMENSIONS;
            }"""
        )
        logger.info("Loaded IMAGE_DIMENSIONS keys: %s", list(registered_dims.keys()))

        for tpl in TEMPLATES:
            tpl_dir = OUTPUT_ROOT / tpl["folder"]
            tpl_dir.mkdir(parents=True, exist_ok=True)

            for fmt in FORMATS:
                out_path = tpl_dir / fmt["filename"]
                exp_w = fmt["expected_width"]
                exp_h = fmt["expected_height"]
                reg_dim = registered_dims.get(fmt["id"], {})
                if reg_dim.get("width") != exp_w or reg_dim.get("height") != exp_h:
                    logger.warning(
                        "Configured dimension mismatch for %s: app=%s expected=%sx%s",
                        fmt["id"],
                        reg_dim,
                        exp_w,
                        exp_h,
                    )

                attempt = 0
                combo_passed = False
                last_error = None
                validation = {}

                while attempt <= MAX_RETRIES and not combo_passed:
                    attempt += 1
                    try:
                        if out_path.exists():
                            out_path.unlink()

                        with page.expect_download(timeout=20000) as download_info:
                            render_info = page.evaluate(
                                """async ({ styleId, formatId, post, brand }) => {
                                    const renderer = await import('/src/services/imageRenderer.js');
                                    const exp = await import('/src/services/exportService.js');
                                    const dt = await import('/src/utils/designTemplates.js');

                                    const dim = dt.IMAGE_DIMENSIONS[formatId] || { width: 1080, height: 1080 };
                                    const canvas = document.createElement('canvas');
                                    canvas.width = dim.width;
                                    canvas.height = dim.height;

                                    await renderer.renderPostToCanvas({
                                        canvas,
                                        post,
                                        brand,
                                        styleId,
                                        formatId,
                                        highResScale: 1,
                                    });

                                    const ok = exp.exportService.downloadCanvas(
                                        canvas,
                                        `${styleId}__${formatId}`,
                                        'png',
                                        1.0
                                    );
                                    return { ok, canvasWidth: canvas.width, canvasHeight: canvas.height };
                                }""",
                                {
                                    "styleId": tpl["id"],
                                    "formatId": fmt["id"],
                                    "post": tpl["post"],
                                    "brand": BRAND_CONFIG,
                                },
                            )

                        download = download_info.value
                        download.save_as(str(out_path))

                        validation = validate_exported_png(out_path, exp_w, exp_h)
                        if (
                            render_info.get("ok")
                            and validation["exists"]
                            and validation["valid_png"]
                            and validation["dimensions_match"]
                            and validation["not_blank_or_transparent"]
                        ):
                            combo_passed = True
                        else:
                            last_error = validation.get("error") or (
                                f"Validation failed: match={validation.get('dimensions_match')} "
                                f"actual={validation.get('actual_width')}x{validation.get('actual_height')} "
                                f"non_blank={validation.get('not_blank_or_transparent')}"
                            )
                    except Exception as exc:
                        last_error = f"Attempt {attempt} exception: {exc}"
                        logger.warning("[%s | %s] %s", tpl["id"], fmt["id"], last_error)

                status = "PASS" if combo_passed else "FAIL"
                if combo_passed:
                    passed_count += 1
                    logger.info(
                        "PASS | %-23s | %-18s | %dx%d | %d bytes | %s",
                        tpl["name"],
                        fmt["name"],
                        validation["actual_width"],
                        validation["actual_height"],
                        validation["size_bytes"],
                        out_path.relative_to(ROOT_DIR),
                    )
                else:
                    failed_count += 1
                    if not validation.get("dimensions_match"):
                        dimension_failures += 1
                    logger.error(
                        "FAIL | %-23s | %-18s | error=%s",
                        tpl["name"],
                        fmt["name"],
                        last_error,
                    )

                results.append(
                    {
                        "template_id": tpl["id"],
                        "template_name": tpl["name"],
                        "format_id": fmt["id"],
                        "format_name": fmt["name"],
                        "expected_dimensions": f"{exp_w}x{exp_h}",
                        "actual_dimensions": (
                            f"{validation.get('actual_width')}x{validation.get('actual_height')}"
                            if validation.get("actual_width")
                            else "N/A"
                        ),
                        "file": str(out_path.relative_to(ROOT_DIR)),
                        "size_bytes": validation.get("size_bytes", 0),
                        "valid_png": validation.get("valid_png", False),
                        "not_blank_or_transparent": validation.get("not_blank_or_transparent", False),
                        "status": status,
                        "error": None if combo_passed else last_error,
                    }
                )

        browser.close()

    elapsed_sec = round(time.time() - start_ts, 2)
    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total_templates": len(TEMPLATES),
        "total_formats": len(FORMATS),
        "total_combinations": len(results),
        "successful_exports": passed_count,
        "failed_exports": failed_count,
        "dimension_validation_failures": dimension_failures,
        "execution_time_seconds": elapsed_sec,
        "output_folder": str(OUTPUT_ROOT.relative_to(ROOT_DIR)),
        "results": results,
    }

    summary_json = REPORT_DIR / "summary.json"
    summary_csv = REPORT_DIR / "summary.csv"

    with open(summary_json, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    with open(summary_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "template_id",
                "template_name",
                "format_id",
                "format_name",
                "expected_dimensions",
                "actual_dimensions",
                "file",
                "size_bytes",
                "valid_png",
                "not_blank_or_transparent",
                "status",
                "error",
            ],
        )
        writer.writeheader()
        writer.writerows(results)

    logger.info(
        "Completed %d/%d combinations in %.2fs (PASS=%d, FAIL=%d, DimFailures=%d)",
        len(results),
        len(TEMPLATES) * len(FORMATS),
        elapsed_sec,
        passed_count,
        failed_count,
        dimension_failures,
    )
    return 0 if failed_count == 0 else 1


if __name__ == "__main__":
    sys.exit(run_suite())
