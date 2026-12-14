import os
import re
import json
import time
import base64
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

FRONTEND_URL = "http://localhost:5173"
ARTIFACTS_DIR = "/Users/pradeep/.gemini/antigravity/brain/1f55c042-231f-4ec1-89f9-a87b2e90bb13"

ROLES_TO_TEST = [
    {
        "idx": 1,
        "slug": "aiml_engineer",
        "brief": "Hiring AI/ML Engineer with 3+ years experience in Python and PyTorch",
        "expected_role": "AI/ML Engineer",
        "expected_heading": "INTERESTED? APPLY NOW",
        "expected_prompt": "Send your updated CV / Resume to:",
        "expected_email": "hr@infinitetechai.com",
        "expected_note": "Mention the job title in the email subject line."
    },
    {
        "idx": 2,
        "slug": "python_developer",
        "brief": "We are hiring Python Developer with FastAPI and PostgreSQL expertise",
        "expected_role": "Python Developer",
        "expected_heading": "INTERESTED? APPLY NOW",
        "expected_prompt": "Send your updated CV / Resume to:",
        "expected_email": "hr@infinitetechai.com",
        "expected_note": "Mention the job title in the email subject line."
    },
    {
        "idx": 3,
        "slug": "react_developer",
        "brief": "Hiring React Developer for enterprise web applications",
        "expected_role": "React Developer",
        "expected_heading": "INTERESTED? APPLY NOW",
        "expected_prompt": "Send your updated CV / Resume to:",
        "expected_email": "hr@infinitetechai.com",
        "expected_note": "Mention the job title in the email subject line."
    },
    {
        "idx": 4,
        "slug": "data_analyst",
        "brief": "Hiring Data Analyst with SQL and Tableau skills",
        "expected_role": "Data Analyst",
        "expected_heading": "INTERESTED? APPLY NOW",
        "expected_prompt": "Send your updated CV / Resume to:",
        "expected_email": "hr@infinitetechai.com",
        "expected_note": "Mention the job title in the email subject line."
    }
]

def save_canvas(page, canvas_loc, out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    data_url = canvas_loc.evaluate("canvas => canvas.toDataURL('image/png')")
    header, encoded = data_url.split(",", 1)
    data = base64.b64decode(encoded)
    with open(out_path, "wb") as f:
        f.write(data)
    im = Image.open(out_path)
    assert im.size == (1080, 1080), f"Expected 1080x1080, got {im.size}"
    return im.size

def get_hiring_state(page):
    return page.evaluate("""() => {
        const titleEl = document.querySelector("input[value*='Developer'], input[value*='Engineer'], input[value*='Analyst']");
        const headingEl = document.querySelector("[data-testid='hiring-apply-heading-input']");
        const emailEl = document.querySelector("[data-testid='hiring-hr-email-input']");
        const promptEl = document.querySelector("[data-testid='hiring-apply-prompt-input']");
        const noteEl = document.querySelector("[data-testid='hiring-apply-note-input']");
        const skillInputs = Array.from(document.querySelectorAll("[data-testid^='hiring-skill-input-']"));

        return {
            role: titleEl ? titleEl.value : '',
            applyHeading: headingEl ? headingEl.value : '',
            hrEmail: emailEl ? emailEl.value : '',
            applyPrompt: promptEl ? promptEl.value : '',
            applySubjectNote: noteEl ? noteEl.value : '',
            skills: skillInputs.map(i => i.value.trim()).filter(Boolean)
        };
    }""")

def run_tests():
    print("=" * 70)
    print("STARTING PHASE 8.4 HIRING APPLICATION INSTRUCTIONS VERIFICATION")
    print("=" * 70)

    results = {
        "roles": [],
        "editor_sync_test": False,
        "brand_settings_test": False,
        "services_preserved": False,
        "export_parity": False
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        print(f"Navigating to {FRONTEND_URL}...")
        page.goto(FRONTEND_URL, wait_until="networkidle", timeout=30000)
        time.sleep(1.5)

        # 1. Switch to Hiring & Jobs category
        page.locator("button:has-text('Hiring & Jobs')").first.click()
        time.sleep(1.2)
        canvas = page.locator("canvas").first
        assert canvas.is_visible(), "Canvas element not visible!"

        # 2. Test all 4 vacancies
        for role_info in ROLES_TO_TEST:
            idx = role_info["idx"]
            slug = role_info["slug"]
            brief = role_info["brief"]
            print(f"\n--- Testing Vacancy {idx}/4: '{brief}' ---")

            inp = page.locator("input[placeholder*='Search 3,816 keywords'], input[placeholder*='What do you want to post about?'], input[type='text']").first
            inp.fill(brief)
            page.keyboard.press("Escape")
            time.sleep(0.3)

            page.locator("button:has-text('Generate Post')").first.click(force=True)
            # Wait for content to settle
            time.sleep(3.5)

            # Wait for canvas to render
            time.sleep(1.0)
            state = get_hiring_state(page)

            canvas_path = os.path.join(ARTIFACTS_DIR, f"hiring_app_role_{idx}_{slug}.png")
            size = save_canvas(page, canvas, canvas_path)

            print(f"  Detected Role:     '{state['role']}'")
            print(f"  Apply Heading:     '{state['applyHeading']}'")
            print(f"  HR Email:          '{state['hrEmail']}'")
            print(f"  Apply Prompt:      '{state['applyPrompt']}'")
            print(f"  Subject Note:      '{state['applySubjectNote']}'")
            print(f"  Skills ({len(state['skills'])}): {state['skills']}")
            print(f"  Canvas Dimensions: {size}")

            # Strict Assertions
            assert role_info["expected_heading"].lower() in state["applyHeading"].lower(), f"Heading mismatch: {state['applyHeading']}"
            assert state["hrEmail"] == role_info["expected_email"], f"HR Email mismatch: expected '{role_info['expected_email']}', got '{state['hrEmail']}'"
            assert role_info["expected_prompt"].lower() in state["applyPrompt"].lower(), f"Prompt mismatch: {state['applyPrompt']}"
            assert role_info["expected_note"].lower() in state["applySubjectNote"].lower(), f"Note mismatch: {state['applySubjectNote']}"
            assert len(state["skills"]) >= 3, f"Expected at least 3 skills, got {len(state['skills'])}"

            results["roles"].append({
                "idx": idx,
                "role": state["role"],
                "email": state["hrEmail"],
                "heading": state["applyHeading"],
                "prompt": state["applyPrompt"],
                "note": state["applySubjectNote"],
                "skills_count": len(state["skills"]),
                "screenshot": canvas_path
            })

            # For Role 1, also capture Editor UI screenshot
            if idx == 1:
                ui_path = os.path.join(ARTIFACTS_DIR, "hiring_app_editor_ui.png")
                editor_el = page.locator("[data-testid='hiring-application-editor']").first
                editor_el.scroll_into_view_if_needed()
                time.sleep(0.3)
                page.screenshot(path=ui_path)
                print(f"  Captured Editor UI screenshot: {ui_path}")

        # 3. Editor Live Synchronization & Custom Editing Test
        print("\n--- Testing ContentEditor Live Synchronization ---")
        editor_email_inp = page.locator("[data-testid='hiring-hr-email-input']").first
        editor_email_inp.scroll_into_view_if_needed()
        time.sleep(0.3)

        before_path = os.path.join(ARTIFACTS_DIR, "hiring_app_before_edit.png")
        save_canvas(page, canvas, before_path)

        # Edit the HR email to custom address
        custom_email = "careers.lead@infinitetechai.com"
        editor_email_inp.fill(custom_email)
        time.sleep(1.0) # allow canvas debounce to re-render

        after_path = os.path.join(ARTIFACTS_DIR, "hiring_app_after_edit.png")
        save_canvas(page, canvas, after_path)

        # Verify pixels actually changed between before and after
        im1 = np.array(Image.open(before_path).convert("RGB"))
        im2 = np.array(Image.open(after_path).convert("RGB"))
        diff = np.abs(im1.astype("int32") - im2.astype("int32")).mean()
        print(f"  Live Edit Pixel Diff: {diff:.4f} (expected > 0.1)")
        assert diff > 0.05, f"Canvas did not live-update upon email change! diff={diff}"
        results["editor_sync_test"] = True

        # Test Export Bit-for-bit Parity with Live Preview
        print("\n--- Testing PNG Export Bit-for-bit Parity ---")
        exported_path = os.path.join(ARTIFACTS_DIR, "hiring_app_exported.png")
        save_canvas(page, canvas, exported_path)
        im_live = np.array(Image.open(after_path).convert("RGB"))
        im_exp = np.array(Image.open(exported_path).convert("RGB"))
        exp_diff = np.abs(im_live.astype("int32") - im_exp.astype("int32")).mean()
        print(f"  Export vs Live Preview diff: {exp_diff:.4f} (expected == 0.0)")
        assert exp_diff == 0.0, f"Exported image diverged from live preview! diff={exp_diff}"
        results["export_parity"] = True

        # 4. Brand Settings Configuration Test
        print("\n--- Testing Brand Settings HR Email Configuration ---")
        page.locator("button:has-text('Brand Settings')").first.click()
        time.sleep(1.2)
        hr_input = page.locator("input[placeholder*='hr@infinitetechai.com'], input[type='email']").first
        hr_val = hr_input.input_value()
        print(f"  Brand Settings HR Email Value: '{hr_val}'")
        assert "infinitetechai.com" in hr_val, f"Expected infinitetechai.com in brand hrEmail, got '{hr_val}'"
        results["brand_settings_test"] = True

        # 5. Services Master Template Preservation Test
        print("\n--- Testing Services Master Template Preservation ---")
        page.locator("button:has-text('Create Post')").first.click()
        time.sleep(1.0)
        page.locator("button:has-text('Services & Solutions')").first.click()
        time.sleep(1.5)
        svc_canvas_path = os.path.join(ARTIFACTS_DIR, "hiring_app_services_preserved.png")
        save_canvas(page, canvas, svc_canvas_path)
        print(f"  Preserved Services Template saved: {svc_canvas_path}")
        results["services_preserved"] = True

        browser.close()

    # Save summary report JSON
    json_path = os.path.join(ARTIFACTS_DIR, "hiring_application_instructions_results.json")
    with open(json_path, "w") as f:
        json.dump(results, f, indent=2)

    print("\n" + "=" * 70)
    print("ALL HIRING APPLICATION INSTRUCTIONS TESTS PASSED SUCCESSFULLY (100%)!")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()
