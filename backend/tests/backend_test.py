"""Backend regression + lead endpoint tests for the Showroom home-screen fix."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Fallback: read frontend .env manually
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")

API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


# ---- Leads ----
class TestLeads:
    def test_create_lead(self, s):
        r = s.post(f"{API}/leads", json={"name": "QA Tester", "area": "Wakad", "source": "virtual-showroom"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == "QA Tester"
        assert data["area"] == "Wakad"
        assert "id" in data
        pytest.lead_id = data["id"]

    def test_list_leads_contains_created(self, s):
        r = s.get(f"{API}/leads")
        assert r.status_code == 200
        ids = [d["id"] for d in r.json()]
        assert pytest.lead_id in ids

    def test_create_lead_invalid_name(self, s):
        r = s.post(f"{API}/leads", json={"name": "", "area": "Wakad"})
        assert r.status_code == 400

    def test_create_lead_invalid_area(self, s):
        r = s.post(f"{API}/leads", json={"name": "QA Tester", "area": ""})
        assert r.status_code == 400


# ---- Generate + Publish regression ----
class TestGeneratePublish:
    def test_generate(self, s):
        r = s.post(f"{API}/generate", json={"category": "Fluted Glass Wardrobe", "location": "Wakad"}, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["blog_html"]
        assert data["gbp_update"]
        assert data["social_caption"]
        pytest.assets = data

    def test_publish(self, s):
        r = s.post(f"{API}/publish", json={
            "category": "Fluted Glass Wardrobe",
            "location": "Wakad",
            "channels": ["blogger", "gbp", "meta"],
            "assets": pytest.assets,
            "image_ids": [],
        })
        assert r.status_code == 200, r.text
        assert r.json()["category"] == "Fluted Glass Wardrobe"


# ---- Config sanity ----
class TestConfig:
    def test_config(self, s):
        r = s.get(f"{API}/config")
        assert r.status_code == 200
        d = r.json()
        assert len(d["categories"]) == 5
        assert "Wakad" in d["locations"]
