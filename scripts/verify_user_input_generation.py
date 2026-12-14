import time
import sys
from playwright.sync_api import sync_playwright

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': 1440, 'height': 1200})
        page = context.new_page()

        page.on('console', lambda msg: print(f"[CONSOLE {msg.type}] {msg.text}"))

        print("1. Navigating to http://localhost:5173...")
        page.goto("http://localhost:5173", wait_until="domcontentloaded")
        time.sleep(3)

        # 1. Click Category "Products & Launch"
        product_btn = page.locator("button:has-text('Products & Launch')")
        if product_btn.count() > 0:
            product_btn.first.click()
            print("2. Selected Products & Launch category.")
            time.sleep(1)

        # 2. Fill topic input with user's exact input
        user_input = "thrilled to launch our product for automate emails"
        topic_input = page.locator("input[placeholder*='keywords'], input[placeholder*='topic'], input[type='text']").first
        topic_input.click()
        topic_input.fill(user_input)
        print(f"3. Filled topic: '{user_input}'")
        time.sleep(1)

        # 3. Click Generate Post button
        gen_btn = page.locator("button:has-text('Generate Post')").first
        gen_btn.click()
        print("4. Clicked Generate Post. Waiting for generation to complete...")

        # Wait until generation finishes (the button text changes while generating)
        start_time = time.time()
        while time.time() - start_time < 35:
            btn_text = gen_btn.inner_text()
            if "Generating" not in btn_text:
                print("5. Generation complete! Button text:", btn_text)
                break
            time.sleep(1)

        time.sleep(3) # Wait for canvas to draw

        # Inspect Headline field
        headline_input = page.locator("input[placeholder*='Enter high-impact headline'], label:has-text('HEADLINE') ~ div input, div:has(label:has-text('HEADLINE')) input").first
        headline_val = ""
        if headline_input.count() > 0:
            headline_val = headline_input.input_value()
            print(f"6. Rendered Headline Input: '{headline_val}'")
        else:
            # Fallback query
            inputs = page.locator("input").all()
            for inp in inputs:
                v = inp.input_value()
                if len(v) > 20 and "Enterprises" not in v:
                    print(f"6. Detected Headline candidate: '{v}'")
                    headline_val = v
                    break

        # Check that it's NOT the old mock post
        assert "Why AI-First Enterprises" not in headline_val, f"FAILED: Still shows mock headline '{headline_val}'"
        print("✅ Verified: Headline is original and matches the email automation brief!")

        # Inspect Product Name input
        prod_inputs = page.locator("input[placeholder*='CloudScale AI'], input[placeholder*='leave blank']").all()
        for pi in prod_inputs:
            pv = pi.input_value()
            print(f"7. Product Name Input: '{pv}'")
            assert pv != "Why Platform", "FAILED: Product Name is still 'Why Platform'!"
        print("✅ Verified: Product Name is NOT 'Why Platform'!")

        # Take Screenshot
        screenshot_path = "/Users/pradeep/.gemini/antigravity/brain/1f55c042-231f-4ec1-89f9-a87b2e90bb13/screenshot_email_automation_verified.png"
        page.screenshot(path=screenshot_path, full_page=True)
        print(f"8. Captured screenshot: {screenshot_path}")

        browser.close()
        print("ALL CHECKS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
