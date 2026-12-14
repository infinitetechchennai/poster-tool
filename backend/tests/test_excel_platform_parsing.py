import io
import openpyxl
from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_parse_demo_workbook_reads_platform_and_size():
    path = "/Users/pradeep/Desktop/automate posting/PostCraft_10_Demo_Keywords_With_Platform.xlsx"
    wb = openpyxl.load_workbook(path)
    ws = wb["Master Intent"]
    assert ws.cell(row=1, column=8).value == "Size"
    assert any("H2:H500" in str(dv.sqref) for dv in ws.data_validations.dataValidation)

    with open(path, "rb") as f:
        res = client.post(
            "/api/excel/parse-keywords",
            files={"file": ("PostCraft_10_Demo_Keywords_With_Platform.xlsx", f, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        )
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["total_rows"] == 10
    assert data["invalid_platform_count"] == 0
    assert data["invalid_size_count"] == 0

    expected_dims = [
        (1080, 1080),
        (1080, 1350),
        (1080, 1920),
        (1200, 675),
        (1200, 627),
        (1080, 1080),
        (1080, 1350),
        (1080, 1920),
        (1200, 675),
        (1200, 627),
    ]
    for row, (exp_w, exp_h) in zip(data["rows"], expected_dims):
        assert row["platform"] == "Instagram"
        assert row["platform_valid"] is True
        assert row["size_valid"] is True
        assert row["target_width"] == exp_w
        assert row["target_height"] == exp_h


def test_parse_all_platform_size_combinations():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Master Intent"
    ws.append([
        "Keyword ID",
        "Original Keyword",
        "Normalized Keyword",
        "Keyword Cluster",
        "Primary Intent (estimated)",
        "Secondary Intent",
        "Platform",
        "size",  # case-insensitive header check
    ])

    platforms = ["Instagram", "LinkedIn", "Facebook", "X (Twitter)"]
    sizes = [
        ("1080x1080", 1080, 1080),
        ("1080x1350", 1080, 1350),
        ("1080x1920", 1080, 1920),
        ("1200x675", 1200, 675),
        ("1200x627", 1200, 627),
    ]

    idx = 1
    expected = {}
    for plat in platforms:
        for sz_val, exp_w, exp_h in sizes:
            kw_id = f"C{idx:02d}"
            ws.append([kw_id, f"topic {idx}", f"topic {idx}", "AI", "Transactional", "None", plat, sz_val])
            expected[kw_id] = (plat, sz_val, exp_w, exp_h)
            idx += 1

    # Also test friendly label aliases, blank Size (backward compatibility), and invalid Size
    ws.append(["LBL01", "cloud migration", "cloud migration", "Cloud", "Transactional", "None", "Instagram", "LinkedIn Landscape"])
    ws.append(["DEF01", "ai consulting", "ai consulting", "AI", "Transactional", "None", "LinkedIn", ""])
    ws.append(["INV01", "devops", "devops", "DevOps", "Transactional", "None", "Instagram", "999x999"])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)

    res = client.post(
        "/api/excel/parse-keywords",
        files={"file": ("all_combos.xlsx", buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["total_rows"] == 23
    assert data["invalid_platform_count"] == 0
    assert data["invalid_size_count"] == 1

    by_id = {r["keyword_id"]: r for r in data["rows"]}
    for kw_id, (plat, sz_val, exp_w, exp_h) in expected.items():
        r = by_id[kw_id]
        assert r["platform"] == plat
        assert r["size"] == sz_val
        assert r["size_valid"] is True
        assert (r["target_width"], r["target_height"]) == (exp_w, exp_h)

    assert (by_id["LBL01"]["platform"], by_id["LBL01"]["size"], by_id["LBL01"]["target_width"], by_id["LBL01"]["target_height"]) == ("Instagram", "1200x627", 1200, 627)
    assert (by_id["DEF01"]["platform"], by_id["DEF01"]["size_source"], by_id["DEF01"]["target_width"], by_id["DEF01"]["target_height"]) == ("LinkedIn", "platform_default", 1200, 627)
    assert by_id["INV01"]["size_valid"] is False
    assert "Invalid Size" in by_id["INV01"]["size_error"]


def test_parse_mixed_platforms_and_invalid_rows():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Master Intent"
    ws.append([
        "Keyword ID",
        "Original Keyword",
        "Normalized Keyword",
        "Keyword Cluster",
        "Primary Intent (estimated)",
        "Secondary Intent",
        "Platform",
    ])
    ws.append(["MIX01", "custom software development", "custom software development", "Software", "Transactional", "None", "Instagram"])
    ws.append(["MIX02", "enterprise cloud migration", "enterprise cloud migration", "Cloud", "Transactional", "None", "LinkedIn"])
    ws.append(["MIX03", "ai chatbot integration", "ai chatbot integration", "AI", "Transactional", "None", "Facebook"])
    ws.append(["MIX04", "generative ai consulting", "generative ai consulting", "GenAI", "Transactional", "None", "X (Twitter)"])
    ws.append(["MIX05", "data analytics services", "data analytics services", "Analytics", "Transactional", "None", ""])
    ws.append(["MIX06", "devops automation services", "devops automation services", "DevOps", "Transactional", "None", "TikTok"])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)

    res = client.post(
        "/api/excel/parse-keywords",
        files={"file": ("mixed.xlsx", buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["total_rows"] == 6
    assert data["invalid_platform_count"] == 2
    assert data["invalid_size_count"] == 0

    by_id = {r["keyword_id"]: r for r in data["rows"]}
    assert (by_id["MIX01"]["platform"], by_id["MIX01"]["target_width"], by_id["MIX01"]["target_height"]) == ("Instagram", 1080, 1080)
    assert (by_id["MIX02"]["platform"], by_id["MIX02"]["target_width"], by_id["MIX02"]["target_height"]) == ("LinkedIn", 1200, 627)
    assert (by_id["MIX03"]["platform"], by_id["MIX03"]["target_width"], by_id["MIX03"]["target_height"]) == ("Facebook", 1080, 1350)
    assert (by_id["MIX04"]["platform"], by_id["MIX04"]["target_width"], by_id["MIX04"]["target_height"]) == ("X (Twitter)", 1200, 675)
    assert by_id["MIX05"]["platform_valid"] is False
    assert by_id["MIX06"]["platform_valid"] is False
