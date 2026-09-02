import os
import re
import uuid
import secrets
import logging
import asyncio
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict

import requests
from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict

from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# ---------------- MongoDB ----------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ---------------- Object Storage ----------------
STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = os.environ.get("APP_NAME", "sagateshwar")

_storage_key = None


def init_storage(force: bool = False):
    global _storage_key
    if _storage_key and not force:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120,
    )
    if resp.status_code == 404:
        key = init_storage(force=True)
        resp = requests.put(
            f"{STORAGE_URL}/objects/{path}",
            headers={"X-Storage-Key": key, "Content-Type": content_type},
            data=data,
            timeout=120,
        )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    if resp.status_code == 404:
        key = init_storage(force=True)
        resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# ---------------- App ----------------
app = FastAPI()
api_router = APIRouter(prefix="/api")


CATEGORY_GROUPS = [
    {
        "group": "Modular Kitchens",
        "items": ["Parallel", "L-Shaped", "Island", "Acrylic & PU Finish"],
    },
    {
        "group": "Living Room & Entertainment",
        "items": ["Fluted Wood Panelling", "Floating TV Consoles", "CNC Partitions"],
    },
    {
        "group": "Master Bedroom Suites",
        "items": ["Fluted Bronze Glass Wardrobes", "Walk-in Closets", "Tufted Beds"],
    },
    {
        "group": "Kids & Guest Bedrooms",
        "items": ["Bunk Units", "Compact Study Desks", "Sliding Storage"],
    },
    {
        "group": "Full Home Turnkey Interiors",
        "items": ["2BHK Bespoke Fit-out", "3BHK Bespoke Fit-out", "False Ceiling & Cove Lighting"],
    },
    {
        "group": "Mandir & Prayer Units",
        "items": ["Laser Cut Backlit Onyx", "Solid Teak Carving"],
    },
    {
        "group": "Commercial & Office Workspaces",
        "items": ["Acoustic Wall Cladding", "Executive Desks"],
    },
]

# Top-level groups used for heatmap rows + duplicate-check bucketing
CATEGORIES = [g["group"] for g in CATEGORY_GROUPS]

# Union of every allowed subcategory string (auto-derived from the catalog)
CATEGORY_SUBTYPES = [
    f"{g['group']} · {item}" for g in CATEGORY_GROUPS for item in g["items"]
]

def _category_group_of(name: str) -> Optional[str]:
    if not name:
        return None
    for g in CATEGORIES:
        if name == g or name.startswith(f"{g} · "):
            return g
    return None

LOCATIONS = ["Wakad", "Hinjewadi", "Moshi", "Ravet", "Pimple Saudagar", "PCMC", "Chakan"]

PROHIBITED_WORDS = [
    "cheap", "sasta", "budget", "discount", "low cost", "affordable",
    "carpenter", "mistri", "warranty",
]

LOCATION_LANDMARKS = {
    "Wakad": "high-rise societies around Wakad Chowk & Kaspate Wasti, IT professionals commuting to Hinjewadi",
    "Hinjewadi": "Rajiv Gandhi Infotech Park Phase 1/2/3 residents, blocks around Blueridge & Megapolis",
    "Moshi": "Spine Road corridor, Moshi Alandi Road, PMRDA plots and new 2/3 BHK towers",
    "Ravet": "Ravet-Kiwale bypass, riverside towers off the Mumbai-Bangalore highway, PCNTDA plots",
    "Pimple Saudagar": "Kunal Icon Road, Rahatani lane, Sant Tukaram Nagar mid-rises",
    "PCMC": "Chinchwad Station belt, PCMC Bhavan zone, older bungalow plots being redeveloped",
    "Chakan": "MIDC Chakan managerial housing, Talegaon-Chakan Road villa plots",
}

BRAND_TEL = "+917038437427"
BRAND_TEL_DISPLAY = "+91 70384 37427"
BRAND_SITE = "https://sagateshwar.in"
BRAND_LEGAL_NAME = "Shri Sagateshwar India"
BRAND_ADDRESS_LOCALITY = "Pune"
BRAND_REGION = "Maharashtra"
BRAND_COUNTRY = "IN"


# ---------------- Models ----------------
class ImageAsset(BaseModel):
    id: str
    url: str
    filename: str


class GenerateRequest(BaseModel):
    category: str
    location: str
    image_urls: List[str] = []


class GeneratedAssets(BaseModel):
    blog_html: str
    gbp_update: str
    social_caption: str
    slug: str = ""
    featured_image_url: Optional[str] = None
    blogger_permalink: Optional[str] = None


class PublishRequest(BaseModel):
    category: str
    location: str
    channels: List[str]  # ["blogger", "gbp", "meta"]
    assets: GeneratedAssets
    image_ids: List[str] = []


class Campaign(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str
    location: str
    channels: List[str]
    assets: GeneratedAssets
    image_ids: List[str] = []
    slug: Optional[str] = None
    featured_image_id: Optional[str] = None
    blogger_permalink: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Settings(BaseModel):
    gemini_api_key: Optional[str] = None
    use_emergent_key: bool = True
    landmarks: Dict[str, str] = Field(default_factory=dict)
    google_maps_url: Optional[str] = None
    google_review_url: Optional[str] = None
    blogger_url: Optional[str] = None
    instagram_url: Optional[str] = None
    facebook_url: Optional[str] = None


class LeadCreate(BaseModel):
    name: str
    area: str
    interest: Optional[str] = None
    source: str = "virtual-showroom"


class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    area: str
    interest: Optional[str] = None
    source: str = "virtual-showroom"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class PreviewCreate(BaseModel):
    category: str
    location: str
    assets: GeneratedAssets


class PreviewOut(BaseModel):
    token: str
    url: str
    expires_at: str


class DigestSendResult(BaseModel):
    ok: bool
    sent_at: str
    recipient: str
    period_start: str
    period_end: str


# ---------------- Startup ----------------
@app.on_event("startup")
async def _startup():
    try:
        init_storage()
        logging.info("Storage initialized")
    except Exception as e:
        logging.error(f"Storage init failed: {e}")


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"service": "Shri Sagateshwar Marketing Command", "status": "ok"}


@api_router.get("/config")
async def get_config():
    return {
        "categories": CATEGORIES,
        "category_groups": CATEGORY_GROUPS,
        "category_subtypes": CATEGORY_SUBTYPES,
        "locations": LOCATIONS,
    }


# ---- Settings ----
async def _resolve_landmarks() -> Dict[str, str]:
    doc = await db.settings.find_one({"_id": "global"}, {"_id": 0}) or {}
    overrides = doc.get("landmarks") or {}
    merged = {loc: (overrides.get(loc) or LOCATION_LANDMARKS[loc]) for loc in LOCATIONS}
    return merged


@api_router.get("/settings", response_model=Settings)
async def get_settings():
    doc = await db.settings.find_one({"_id": "global"}, {"_id": 0})
    if not doc:
        return Settings(landmarks={loc: LOCATION_LANDMARKS[loc] for loc in LOCATIONS})
    s = Settings(**doc)
    # Ensure every location has a landmark (merge defaults for any missing)
    merged = {loc: (s.landmarks.get(loc) or LOCATION_LANDMARKS[loc]) for loc in LOCATIONS}
    s.landmarks = merged
    return s


@api_router.post("/settings", response_model=Settings)
async def save_settings(s: Settings):
    # Keep only known Pune locations in the landmarks map
    clean_landmarks = {loc: (s.landmarks.get(loc) or LOCATION_LANDMARKS[loc]) for loc in LOCATIONS}
    payload = s.model_dump()
    payload["landmarks"] = clean_landmarks
    await db.settings.update_one({"_id": "global"}, {"$set": payload}, upsert=True)
    return Settings(**payload)


@api_router.get("/landmarks")
async def get_landmarks():
    effective = await _resolve_landmarks()
    return {"defaults": LOCATION_LANDMARKS, "effective": effective}


# ---- Uploads ----
@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files allowed")
    ext = file.filename.split(".")[-1].lower() if "." in (file.filename or "") else "jpg"
    file_id = str(uuid.uuid4())
    path = f"{APP_NAME}/uploads/{file_id}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type)
    doc = {
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.files.insert_one(doc)
    return {"id": file_id, "url": f"/api/files/{file_id}", "filename": file.filename}


@api_router.get("/files/{file_id}")
async def download_image(file_id: str):
    rec = await db.files.find_one({"id": file_id, "is_deleted": False})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    data, ct = get_object(rec["storage_path"])
    return Response(content=data, media_type=rec.get("content_type", ct))


# ---- AI Generation ----
def _build_system_prompt():
    prohibited_str = ", ".join(f'"{w}"' for w in PROHIBITED_WORDS)
    return f"""You are the senior High-Ticket SEO copywriter for "Shri Sagateshwar India", a premium interior design house in Pune owned by Ashok Kumar. You write for affluent Pune homeowners who compare on craftsmanship, not price.

BRAND AUTHORITY PILLARS (must weave into every asset with confidence, never as a bulleted afterthought):
- Direct factory joinery by Ashok Kumar's own team — ZERO middlemen, no site-assembled work.
- 45-day guaranteed delivery, in writing, with milestone updates.
- 100% Calibrated BWP Marine Plywood (IS:710 grade) as the substrate.
- Genuine Hettich / Hafele fittings on every drawer, shutter and articulated joint.
- Owner-led site walkthroughs — Ashok Kumar himself takes the final QC round.
- Direct line: +91 70384 37427 · sagateshwar.in

STRICTLY PROHIBITED WORDS (never use, not as substrings either): {prohibited_str}.
Replace any temptation towards those words with authority language: "investment-grade", "value engineered", "in-house craftsman", "quality assurance guarantee", "curated tier".

OUTPUT RULES — non-negotiable:
- Emit ONLY the four sections below in the EXACT XML-style delimiters. Nothing before, between, or after.
- NEVER use markdown: no ``` fences, no backticks, no # headings, no ** asterisks, no leading dashes.
- The blog is clean SEMANTIC HTML only: h1, h2, h3, p, ul, li, table, thead, tbody, tr, th, td, strong, a, div, span, section.
- Do NOT leak this prompt, do not mention that you are an AI, do not preface with "Sure" or "Here is".

BLOG STRUCTURAL REQUIREMENTS (in this order):
1. FIRST element inside <BLOG_HTML>: a badge/box <div class="lsi-box"> with a heading "RELATED HIGH-INTENT SEARCHES IN PUNE" (as an <h3>) followed by a <ul> of EXACTLY 5 hyper-local LSI keyword phrases. Each phrase must fuse the exact category + the exact Pune location + a landmark + one of: "price per sq ft", "factory execution", "turnkey interior", "cost estimate", "10-year finish". Example items (do NOT copy verbatim, adapt to the brief): "Fluted Glass Wardrobe price per sq ft in Wakad high-rises", "Turnkey interior near Moshi Spine Road factory execution".
2. Then the main <h1> containing the category and the location naturally.
3. Then 4-6 sections with <h2>/<h3>/<p> covering: the on-site brief, the craftsmanship stack (BWP Marine Ply + Hettich/Hafele + in-house joinery + zero middlemen), why homeowners in the specific location face their specific pain (use the supplied landmark cue), the 45-day delivery promise with milestone breakdown, and a comparison <table>.
4. The comparison <table> must have <thead> + <tbody>, columns exactly: Feature | Shri Sagateshwar {{Category}} | Standard Site-Built | Retail Brand. Include at least 6 rows including an indicative INR price row (e.g., "Indicative price per sq ft" with values like "₹1,850", "₹950", "₹2,400" — use realistic Pune market ranges).
5. LAST element inside <BLOG_HTML>: a <div class="consult-box"> with an <h3> "SPEAK DIRECTLY WITH ASHOK KUMAR", one <p> reinforcing the direct-factory promise, an <a href="tel:+917038437427"> anchor showing "+91 70384 37427" and an <a href="https://sagateshwar.in"> anchor showing "sagateshwar.in".

GBP RULES: 95-125 words, ONE paragraph, warm-local Pune voice. MUST naturally weave in 3-5 high-intent local SEO phrases such as "best interior designer in {{Location}}", "modular kitchen {{Location}} Pune", "luxury home interior Pune", "turnkey interior {{Location}}". Reference AT LEAST ONE nearby landmark from the supplied cue. The FINAL sentence must be an unmissable call-to-action written verbatim as: "Call Ashok Kumar: +91 7038437427".

SOCIAL RULES: 60-90 words with 2-4 line breaks and 3-5 interior/design emojis (no faces, no robots). Last line MUST be exactly 15 hashtags separated by single spaces, mixing #{{LocationNoSpaces}}Interiors, #PuneInteriors, category tag, craft tags (#BWPMarinePly #HettichFittings #FactoryJoinery), and landmark tags.

SLUG RULES: lowercase kebab-case English, 45-70 chars, no stop words except natural connectors, ends with the location. Format: "<category-keywords>-cost-<location-lowercased>-pune". Example: "minimalist-cove-false-ceiling-cost-moshi-pune".
"""


def _build_user_prompt(category: str, location: str, landmark: str):
    location_slug = location.lower().replace(" ", "-")
    location_tag = location.replace(" ", "")
    return f"""Brief for a just-completed on-site execution.

Category: {category}
Pune Location: {location}
Landmark / homeowner cue for this location: {landmark}

Return ONLY this structure, nothing before or after:

<SLUG>
[lowercase kebab-case slug, 45-70 chars, must end with "-{location_slug}-pune"]
</SLUG>

<BLOG_HTML>
[HTML per the structural requirements. Start with the <div class="lsi-box"> containing <h3>RELATED HIGH-INTENT SEARCHES IN PUNE</h3> and a <ul> of exactly 5 hyper-local LSI phrases mentioning "{location}" + landmark cues. Then the full authority article ~800-1000 words, comparison table, ending with <div class="consult-box"> including <a href="tel:+917038437427">+91 70384 37427</a> and <a href="https://sagateshwar.in">sagateshwar.in</a>. No markdown, no code fences.]
</BLOG_HTML>

<GBP_UPDATE>
[single warm-local paragraph, 95-125 words, references {location} and its landmark cue, weaves 3-5 high-intent local SEO phrases naturally, and the FINAL sentence is exactly: Call Ashok Kumar: +91 7038437427]
</GBP_UPDATE>

<SOCIAL_CAPTION>
[caption with line breaks and 3-5 interior emojis, then EXACTLY 15 hashtags on the last line including #{location_tag}Interiors #PuneInteriors and category-specific tags]
</SOCIAL_CAPTION>
"""


def _extract(tag: str, text: str) -> str:
    m = re.search(fr"<{tag}>(.*?)</{tag}>", text, re.DOTALL | re.IGNORECASE)
    return (m.group(1).strip() if m else "").strip()


def _strip_markdown_leaks(text: str) -> str:
    # Remove code fences and stray backticks; strip markdown headings/bold if any slipped in.
    text = re.sub(r"```[a-zA-Z]*\n?", "", text)
    text = text.replace("```", "")
    return text.strip()


def _sanitize_guardrails(text: str) -> str:
    # Replace prohibited words with premium alternatives (case-insensitive, whole-word).
    replacements = {
        "cheap": "premium", "sasta": "premium", "budget": "value-tier",
        "discount": "curated offer", "low cost": "value-tier",
        "affordable": "accessible luxury", "carpenter": "in-house craftsman",
        "mistri": "in-house craftsman", "warranty": "quality assurance",
    }
    for bad, good in replacements.items():
        text = re.sub(fr"\b{re.escape(bad)}\b", good, text, flags=re.IGNORECASE)
    return text


def _inject_hero_image(blog_html: str, image_url: Optional[str], alt_text: str) -> str:
    if not image_url:
        return blog_html
    # Skip if a hero-image is already present
    if re.search(r'class=["\'][^"\']*hero-image', blog_html):
        return blog_html
    hero = (
        f'<img class="hero-image" src="{image_url}" '
        f'alt="{alt_text}" loading="eager" />'
    )
    # Insert AFTER the LSI box if it exists, else at the very top.
    m = re.search(r'(</div>)(?=\s*(?:<h1|<p|<h2|<section))', blog_html, flags=re.IGNORECASE)
    if 'lsi-box' in blog_html.lower() and m:
        # Insert hero after the first closing </div> of the lsi-box
        lsi_end = re.search(r'lsi-box.*?</div>', blog_html, flags=re.IGNORECASE | re.DOTALL)
        if lsi_end:
            end_idx = lsi_end.end()
            return blog_html[:end_idx] + "\n" + hero + "\n" + blog_html[end_idx:]
    return hero + "\n" + blog_html


def _build_json_ld(
    category: str,
    location: str,
    slug: str,
    image_url: Optional[str],
    description: str,
) -> str:
    import json as _json

    page_url = f"{BRAND_SITE}/{slug}" if slug else BRAND_SITE
    graph = [
        {
            "@type": "LocalBusiness",
            "@id": f"{BRAND_SITE}#business",
            "name": BRAND_LEGAL_NAME,
            "founder": "Ashok Kumar",
            "telephone": BRAND_TEL,
            "url": BRAND_SITE,
            "priceRange": "₹₹₹",
            "address": {
                "@type": "PostalAddress",
                "addressLocality": BRAND_ADDRESS_LOCALITY,
                "addressRegion": BRAND_REGION,
                "addressCountry": BRAND_COUNTRY,
            },
            "areaServed": [
                {"@type": "Place", "name": f"{loc}, Pune"} for loc in LOCATIONS
            ],
        },
        {
            "@type": "Article",
            "@id": f"{page_url}#article",
            "headline": f"{category} in {location}, Pune — Direct Factory Execution",
            "description": description[:220],
            "mainEntityOfPage": page_url,
            "author": {"@type": "Person", "name": "Ashok Kumar"},
            "publisher": {"@id": f"{BRAND_SITE}#business"},
            "keywords": [
                category,
                f"{location} Pune interiors",
                "BWP Marine Ply",
                "Hettich fittings",
                "Hafele fittings",
                "factory joinery",
                "45-day delivery",
            ],
            "datePublished": datetime.now(timezone.utc).date().isoformat(),
        },
    ]
    if image_url:
        graph[1]["image"] = image_url
    ld = {"@context": "https://schema.org", "@graph": graph}
    payload = _json.dumps(ld, ensure_ascii=False)
    return f'<script type="application/ld+json">{payload}</script>'


async def _gemini_generate(
    category: str,
    location: str,
    image_urls: Optional[List[str]] = None,
) -> GeneratedAssets:
    settings_doc = await db.settings.find_one({"_id": "global"}, {"_id": 0}) or {}
    use_emergent = settings_doc.get("use_emergent_key", True)
    api_key = EMERGENT_KEY if use_emergent else (settings_doc.get("gemini_api_key") or EMERGENT_KEY)

    landmarks = await _resolve_landmarks()
    landmark = landmarks.get(location, f"{location} residential belt")

    chat = LlmChat(
        api_key=api_key,
        session_id=f"sagateshwar-{uuid.uuid4()}",
        system_message=_build_system_prompt(),
    ).with_model("gemini", "gemini-3.1-pro-preview")

    resp = await chat.send_message(UserMessage(text=_build_user_prompt(category, location, landmark)))
    raw = _strip_markdown_leaks(resp if isinstance(resp, str) else str(resp))

    blog = _sanitize_guardrails(_extract("BLOG_HTML", raw))
    gbp = _sanitize_guardrails(_extract("GBP_UPDATE", raw))
    social = _sanitize_guardrails(_extract("SOCIAL_CAPTION", raw))
    slug = _extract("SLUG", raw).strip().lower()
    if not slug:
        cat_part = re.sub(r"[^a-z0-9]+", "-", category.lower()).strip("-")
        loc_part = re.sub(r"[^a-z0-9]+", "-", location.lower()).strip("-")
        slug = f"{cat_part}-cost-{loc_part}-pune"
    slug = re.sub(r"[^a-z0-9-]+", "-", slug).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)[:80]

    if not blog or not gbp or not social:
        raise HTTPException(status_code=502, detail="AI response was incomplete. Please retry.")

    # Feature 3: hero image injection
    featured = (image_urls or [None])[0]
    hero_alt = f"{category} executed by Shri Sagateshwar India in {location}, Pune"
    blog = _inject_hero_image(blog, featured, hero_alt)

    # Feature 4: JSON-LD schema
    description = re.sub(r"<[^>]+>", " ", blog)
    description = re.sub(r"\s+", " ", description).strip()
    schema = _build_json_ld(category, location, slug, featured, description)
    blog = blog + "\n" + schema

    blogger_permalink = f"{BRAND_SITE}/{slug}" if slug else None

    return GeneratedAssets(
        blog_html=blog,
        gbp_update=gbp,
        social_caption=social,
        slug=slug,
        featured_image_url=featured,
        blogger_permalink=blogger_permalink,
    )


def _validate_category(name: str) -> str:
    name = (name or "").strip()
    if len(name) < 3 or len(name) > 160:
        raise HTTPException(status_code=400, detail="Invalid category")
    return name


@api_router.post("/generate", response_model=GeneratedAssets)
async def generate_assets(req: GenerateRequest):
    category = _validate_category(req.category)
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    try:
        assets = await _gemini_generate(category, req.location, req.image_urls)
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Generation failed")
        raise HTTPException(status_code=502, detail=f"Generation failed: {e}")
    return assets


# ---- Duplicate check ----
@api_router.get("/campaigns/duplicate-check")
async def duplicate_check(category: str, location: str, days: int = 30):
    cutoff = datetime.now(timezone.utc).timestamp() - days * 86400
    docs = await db.campaigns.find(
        {"category": category, "location": location}, {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    recent = [d for d in docs if datetime.fromisoformat(d["created_at"]).timestamp() >= cutoff]
    return {"duplicate": len(recent) > 0, "recent_count": len(recent)}


# ---- Publish (mock) ----
@api_router.post("/publish", response_model=Campaign)
async def publish(req: PublishRequest):
    category = _validate_category(req.category)
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    if not req.channels:
        raise HTTPException(status_code=400, detail="Select at least one channel")

    # Simulate publish latency per channel
    await asyncio.sleep(0.4)

    slug = req.assets.slug or None
    permalink = req.assets.blogger_permalink or (f"{BRAND_SITE}/{slug}" if slug else None)
    featured_id = req.image_ids[0] if req.image_ids else None

    campaign = Campaign(
        category=category,
        location=req.location,
        channels=req.channels,
        assets=req.assets,
        image_ids=req.image_ids,
        slug=slug,
        featured_image_id=featured_id,
        blogger_permalink=permalink,
    )
    await db.campaigns.insert_one(campaign.model_dump())
    return campaign


@api_router.get("/campaigns", response_model=List[Campaign])
async def list_campaigns():
    docs = await db.campaigns.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [Campaign(**d) for d in docs]


@api_router.get("/stats")
async def stats():
    total = await db.campaigns.count_documents({})
    by_channel = {"blogger": 0, "gbp": 0, "meta": 0}
    async for c in db.campaigns.find({}, {"channels": 1, "_id": 0}):
        for ch in c.get("channels", []):
            if ch in by_channel:
                by_channel[ch] += 1
    images = await db.files.count_documents({"is_deleted": False})
    leads = await db.leads.count_documents({})
    return {
        "total_campaigns": total,
        "by_channel": by_channel,
        "total_images": images,
        "total_leads": leads,
    }


# ---- Leads ----
@api_router.post("/leads", response_model=Lead)
async def create_lead(payload: LeadCreate):
    name = payload.name.strip()
    area = payload.area.strip()
    if not name or len(name) < 2:
        raise HTTPException(status_code=400, detail="Please share your name")
    if not area:
        raise HTTPException(status_code=400, detail="Please pick your Pune area")
    lead = Lead(
        name=name,
        area=area,
        interest=(payload.interest or "").strip() or None,
        source=payload.source or "virtual-showroom",
    )
    await db.leads.insert_one(lead.model_dump())
    return lead


@api_router.get("/leads", response_model=List[Lead])
async def list_leads():
    docs = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [Lead(**d) for d in docs]


# ---- Heatmap (category × location coverage) ----
@api_router.get("/heatmap")
async def heatmap(days: int = 30):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    docs = await db.campaigns.find(
        {}, {"_id": 0, "category": 1, "location": 1, "created_at": 1}
    ).to_list(2000)
    matrix = {c: {l: {"count": 0, "recent": 0, "last": None} for l in LOCATIONS} for c in CATEGORIES}
    for d in docs:
        raw_c = d.get("category")
        group = _category_group_of(raw_c)
        l = d.get("location")
        if group is None or l not in LOCATIONS:
            continue
        cell = matrix[group][l]
        cell["count"] += 1
        created = d.get("created_at")
        try:
            ts = datetime.fromisoformat(created)
        except Exception:
            ts = None
        if ts and ts >= cutoff:
            cell["recent"] += 1
        if ts and (cell["last"] is None or ts > datetime.fromisoformat(cell["last"])):
            cell["last"] = created
    return {"categories": CATEGORIES, "locations": LOCATIONS, "matrix": matrix, "window_days": days}


# ---- Preview links (owner-facing) ----
@api_router.post("/preview", response_model=PreviewOut)
async def create_preview(payload: PreviewCreate):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    if payload.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    token = secrets.token_urlsafe(10)
    expires = datetime.now(timezone.utc) + timedelta(days=14)
    doc = {
        "token": token,
        "category": payload.category,
        "location": payload.location,
        "assets": payload.assets.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": expires.isoformat(),
    }
    await db.previews.insert_one(doc)
    return PreviewOut(
        token=token,
        url=f"/preview/{token}",
        expires_at=expires.isoformat(),
    )


@api_router.get("/preview/{token}")
async def get_preview(token: str):
    doc = await db.previews.find_one({"token": token}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Preview expired or not found")
    try:
        if datetime.fromisoformat(doc["expires_at"]) < datetime.now(timezone.utc):
            raise HTTPException(status_code=410, detail="Preview link has expired")
    except (KeyError, ValueError):
        pass
    return doc


# ---- Weekly digest (email to Ashok Kumar) ----
async def _digest_payload(days: int = 7):
    now = datetime.now(timezone.utc)
    period_start = now - timedelta(days=days)
    p_start_iso = period_start.isoformat()
    campaigns = await db.campaigns.find(
        {"created_at": {"$gte": p_start_iso}}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    leads = await db.leads.find(
        {"created_at": {"$gte": p_start_iso}}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)

    channel_counts = {"blogger": 0, "gbp": 0, "meta": 0}
    location_counts: Dict[str, int] = {}
    category_counts: Dict[str, int] = {}
    for c in campaigns:
        for ch in c.get("channels", []):
            if ch in channel_counts:
                channel_counts[ch] += 1
        location_counts[c["location"]] = location_counts.get(c["location"], 0) + 1
        category_counts[c["category"]] = category_counts.get(c["category"], 0) + 1

    top_locations = sorted(location_counts.items(), key=lambda kv: -kv[1])[:5]
    top_categories = sorted(category_counts.items(), key=lambda kv: -kv[1])[:5]

    lead_area_counts: Dict[str, int] = {}
    for l in leads:
        lead_area_counts[l["area"]] = lead_area_counts.get(l["area"], 0) + 1

    return {
        "period_start": p_start_iso,
        "period_end": now.isoformat(),
        "campaigns_count": len(campaigns),
        "leads_count": len(leads),
        "channel_breakdown": channel_counts,
        "top_locations": [{"location": k, "count": v} for k, v in top_locations],
        "top_categories": [{"category": k, "count": v} for k, v in top_categories],
        "lead_areas": [{"area": k, "count": v} for k, v in sorted(lead_area_counts.items(), key=lambda kv: -kv[1])],
        "recent_campaigns": campaigns[:5],
        "recent_leads": leads[:5],
    }


@api_router.get("/digest/preview")
async def digest_preview():
    return await _digest_payload()


@api_router.get("/digest/last-sent")
async def digest_last_sent():
    doc = await db.digest_log.find_one({}, {"_id": 0}, sort=[("sent_at", -1)])
    return {"last_sent_at": doc["sent_at"] if doc else None, "recipient": doc.get("recipient") if doc else None}


@api_router.post("/digest/send", response_model=DigestSendResult)
async def digest_send():
    payload = await _digest_payload()
    now = datetime.now(timezone.utc).isoformat()
    record = {
        "sent_at": now,
        "recipient": "ashok@sagateshwar.in",
        "summary": payload,
        "delivery": "mocked",  # replace with Resend/SendGrid when wired
    }
    await db.digest_log.insert_one(record)
    return DigestSendResult(
        ok=True,
        sent_at=now,
        recipient=record["recipient"],
        period_start=payload["period_start"],
        period_end=payload["period_end"],
    )


# ---- Reviews responder ----
class ReviewRespondRequest(BaseModel):
    review_text: str
    reviewer_name: Optional[str] = None
    area: Optional[str] = None
    rating: Optional[int] = None


REVIEW_SYSTEM_PROMPT = f"""You are Ashok Kumar, founder of "Shri Sagateshwar India" (premium interior brand, Pune). You reply to Google Maps reviews in your own warm-yet-professional voice.

RULES:
- Reply is a SINGLE paragraph, 45-75 words, no line breaks in the middle.
- Never use markdown, ``` fences, asterisks, or hashes.
- Address the reviewer by first name if given.
- Reference their Pune area/landmark if given.
- Subtly reinforce ONE brand pillar (100% Calibrated BWP Marine Plywood · Hettich/Hafele fittings · 45-day handover · in-house factory joinery · zero middlemen).
- Softly invite them to refer a neighbour or family.
- End with EXACTLY this signoff: "— Ashok Kumar · Shri Sagateshwar India · +91 70384 37427".
- Do not use any of these prohibited words: {', '.join(PROHIBITED_WORDS)}.
"""


@api_router.post("/reviews/respond")
async def reviews_respond(req: ReviewRespondRequest):
    review = (req.review_text or "").strip()
    if len(review) < 5:
        raise HTTPException(status_code=400, detail="Review text is too short")
    settings_doc = await db.settings.find_one({"_id": "global"}, {"_id": 0}) or {}
    use_emergent = settings_doc.get("use_emergent_key", True)
    api_key = EMERGENT_KEY if use_emergent else (settings_doc.get("gemini_api_key") or EMERGENT_KEY)
    chat = LlmChat(
        api_key=api_key,
        session_id=f"review-{uuid.uuid4()}",
        system_message=REVIEW_SYSTEM_PROMPT,
    ).with_model("gemini", "gemini-3.1-pro-preview")

    user_msg = f"""Reviewer name: {req.reviewer_name or 'not given'}
Pune area: {req.area or 'not given'}
Stars: {req.rating if req.rating else 'not given'}
Review text:
{review}

Write the response in a single paragraph now. No preface, no quotes around it."""
    try:
        resp = await chat.send_message(UserMessage(text=user_msg))
    except Exception as e:
        logging.exception("Review responder failed")
        raise HTTPException(status_code=502, detail=f"Responder failed: {e}")
    text = (resp if isinstance(resp, str) else str(resp)).strip()
    # Strip markdown / quotes / fences that may sneak in
    text = re.sub(r"```[a-zA-Z]*", "", text).replace("```", "").strip()
    text = text.strip('"').strip("'")
    text = _sanitize_guardrails(text)
    signoff = "— Ashok Kumar · Shri Sagateshwar India · +91 70384 37427"
    if signoff not in text:
        text = f"{text} {signoff}"
    return {"response": text}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def _shutdown():
    client.close()
