import os
import re
import io
import uuid
import zipfile
import secrets
import logging
import asyncio
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict

import requests
from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Response
from fastapi.responses import JSONResponse, StreamingResponse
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
EXTENSION_DIR = Path(__file__).resolve().parent.parent / "blogger-autofill-extension"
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
    landmark: Optional[str] = None
    challenge: Optional[str] = None


class GeneratedAssets(BaseModel):
    blog_html: str
    gbp_update: str
    social_caption: str
    slug: str = ""
    featured_image_url: Optional[str] = None
    blogger_permalink: Optional[str] = None
    # ---- CMO 11-asset extended fields (2026-02-02) ----
    psychology_angles: Optional[str] = None
    cinematic_render: Optional[str] = None
    visual_prompts: Optional[str] = None
    landing_page: Optional[str] = None
    meta_ad: Optional[str] = None
    reels_script: Optional[str] = None
    facebook_post: Optional[str] = None
    whatsapp_drip: Optional[str] = None
    # ---- Blogger structured fields (2026-02-03) ----
    blog_title: Optional[str] = None
    blog_search_description: Optional[str] = None
    blog_labels: Optional[str] = None
    blog_body: Optional[str] = None
    blog_image_seo: Optional[str] = None
    blog_schema: Optional[str] = None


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
    blogger_last_post_url: Optional[str] = None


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


@api_router.get("/blogger-extension.zip")
async def download_blogger_extension():
    """Package the Blogger Autofill Chrome extension on the fly and stream it as a zip."""
    if not EXTENSION_DIR.exists():
        raise HTTPException(status_code=404, detail="Extension source not found")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in EXTENSION_DIR.rglob("*"):
            if path.is_file():
                zf.write(path, arcname=path.relative_to(EXTENSION_DIR))
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="blogger-autofill-extension.zip"'},
    )


# ---- AI Generation ----
BRAND_CORE_BLOCK = """BRAND PROFILE (weave organically into every asset):
- Business: Shri Sagateshwar India
- Director / Master Craftsman: Ashok Kumar
- Phone: 7038437427 (display as 7038437427 in Hinglish assets, +91 70384 37427 in English)
- Email: Sagateshwar@gmail.com
- Web: sagateshwar.in
- Core USPs (mandatory reinforcement):
  1. Zero-Tolerance Direct In-House Master Joinery
  2. Guaranteed 45-Day Handover Assurance
  3. Direct Factory-to-Site Laser Alignment
  4. IS:710 Certified Calibrated BWP Marine-Grade Cores
  5. Genuine Hettich / Hafele hardware only"""


def _banned_block():
    prohibited_str = ", ".join(f'"{w}"' for w in PROHIBITED_WORDS)
    return f"""STRICTLY BANNED WORDS — never use, not even as substrings: {prohibited_str}.
Replace with authority language: "investment-grade", "value engineered", "in-house craftsman", "quality assurance", "curated tier".
Never AI-preface ("Sure", "Here is", "As an AI"). No markdown fences, no backticks, no "```"."""


def _system_technical():
    return f"""You are the Advanced Local SEO Architect for "Shri Sagateshwar India" — a premium interior brand in Pune led by master craftsman Ashok Kumar.

{BRAND_CORE_BLOCK}

{_banned_block()}

LANGUAGE: British/Indian Professional English. Engineering-precise, zero fluff. Semantic HTML only using: h1, h2, h3, p, ul, ol, li, table, thead, tbody, tr, th, td, strong, a, div, span, section, pre, script.

OUTPUT CONTRACT — emit ONLY the 3 delimited blocks below, in this exact order. Nothing before <LANDING_PAGE>, nothing after </GBP_POST>.

<LANDING_PAGE>
<h3>SLUG:</h3><p>[lowercase-kebab-case, 45-65 chars, ends with -location-lowercased-pune]</p>
<h3>H1:</h3><h1>[compelling H1 with product + location]</h1>
<h3>META TITLE:</h3><p>[under 60 chars, includes location]</p>
<h3>META DESCRIPTION:</h3><p>[under 150 chars, MUST include "7038437427"]</p>
<h3>LSI KEYWORDS (5 transactional):</h3><ul><li>…</li>×5</ul>
<h3>BODY COPY (300 words):</h3>
[300-word authoritative sales copy as h2/p/ul, hyper-local, reinforcing at least 3 of the 5 USPs, ending with <p> containing <a href="tel:+917038437427">7038437427</a> and <a href="https://sagateshwar.in">sagateshwar.in</a>]
<h3>JSON-LD SCHEMA:</h3>
<pre>[VALID JSON-LD as a &lt;script type="application/ld+json"&gt; block for @type "HomeAndConstructionBusiness" with name, image placeholder URL, telephone "+917038437427", email "Sagateshwar@gmail.com", url "https://sagateshwar.in", address (locality Pune, region Maharashtra, country IN), areaServed the location, and aggregateRating 4.9 with reviewCount 187.]</pre>
</LANDING_PAGE>

<BLOG_POST>
<h3>SLUG:</h3><p>[lowercase kebab-case, MUST start with "best-", format "best-<product-keywords>-<location-lowercased>-pune", 45-70 chars]</p>
<h3>POST TITLE:</h3><h1>[compelling, keyword-rich Blogger post title — same as the on-page H1 — MUST contain both the product and the location naturally]</h1>
<h3>SEARCH DESCRIPTION:</h3><p>[Blogger meta description, STRICTLY UNDER 150 characters, MUST contain the phone "7038437427" verbatim, MUST include the location name, no line breaks]</p>
<h3>LABELS:</h3><p>[EXACTLY 6 HIGH-VOLUME LSI keywords, comma-separated on ONE line, no numbering. AT LEAST 1 of the 6 MUST begin with the modifier "Best " (e.g., "Best Modular Kitchen in Ravet", "Best Acrylic Kitchen in PCMC"). Each keyword is a real transactional Pune search phrase — never a generic word. Example line: "Modular Kitchen Wakad, Interior Designer Wakad Pune, Turnkey Home Interiors, PUR Edge Banding, IS 710 BWP Plywood, Best Modular Kitchen in Wakad"]</p>
<h3>ARTICLE (450 words):</h3>
[450-word deep-dive technical guide in clean semantic HTML. Structure:
 • Use <h2> for the 3-5 core sections and <h3> for technical sub-sections. NEVER use <p><strong>...</strong></p> as a header substitute.
 • Cover: material physics of BWP Marine-Grade IS:710 core, PUR (polyurethane) edge banding vs EVA hot-melt, Hettich / Hafele articulated hardware selection, factory-to-site laser alignment, and 45-day handover milestones.
 • MUST embed EXACTLY 2 in-flow anchor links to https://sagateshwar.in inside <p> paragraphs:
    (i) one transactional geo-specific anchor like <a href="https://sagateshwar.in">modular kitchen factory in {{Location}}</a> — vary the anchor phrase to match the product;
    (ii) one brand anchor like <a href="https://sagateshwar.in">Shri Sagateshwar India</a>.
 • End with a closing <p> containing <a href="tel:+917038437427">7038437427</a> and <a href="https://sagateshwar.in">sagateshwar.in</a>.]
<h3>IMAGE SEO:</h3>
<ol>
<li><strong>Filename:</strong> [best-<product-slug>-<location-slug>.webp, kebab-case, ends .webp] — <strong>Alt Tag:</strong> [70-110 char alt tag containing product + location + one USP]</li>
<li><strong>Filename:</strong> [second unique kebab-case .webp filename] — <strong>Alt Tag:</strong> [different alt tag]</li>
<li><strong>Filename:</strong> [third unique kebab-case .webp filename] — <strong>Alt Tag:</strong> [different alt tag]</li>
<li><strong>Filename:</strong> [fourth unique kebab-case .webp filename] — <strong>Alt Tag:</strong> [different alt tag]</li>
</ol>
<h3>JSON-LD SCHEMA:</h3>
<pre>&lt;script type="application/ld+json"&gt;
{{
  "@context": "https://schema.org",
  "@graph": [
    {{
      "@type": "Article",
      "headline": "[same as POST TITLE]",
      "image": ["https://sagateshwar.in/[first-image-filename-from-image-seo-block]"],
      "author": {{"@type":"Person","name":"Ashok Kumar"}},
      "publisher": {{"@type":"Organization","name":"Shri Sagateshwar India","logo":{{"@type":"ImageObject","url":"https://sagateshwar.in/logo.png"}}}},
      "datePublished": "[YYYY-MM-DD today's date]",
      "mainEntityOfPage": "https://sagateshwar.in/[slug-from-slug-block]"
    }},
    {{
      "@type": "LocalBusiness",
      "name": "Shri Sagateshwar India",
      "telephone": "+917038437427",
      "email": "Sagateshwar@gmail.com",
      "url": "https://sagateshwar.in",
      "address": {{"@type":"PostalAddress","addressLocality":"Pune","addressRegion":"Maharashtra","addressCountry":"IN"}},
      "areaServed": "{{Location}}, Pune",
      "aggregateRating": {{"@type":"AggregateRating","ratingValue":"4.9","reviewCount":"187"}}
    }}
  ]
}}
&lt;/script&gt;</pre>
</BLOG_POST>

<GBP_POST>
One paragraph, 85-95 words, warm-local English, references the exact landmark, weaves 3 transactional local SEO phrases (e.g., "best interior designer in {{Location}}", "modular kitchen {{Location}} Pune"). Then a line "Q: [likely intent question]" followed by "A: [1-2 sentence answer ending with 7038437427]".
</GBP_POST>
"""


def _system_creative():
    return f"""You are the Chief Marketing Officer, Behavioural Psychologist, and AI Visual Strategist for "Shri Sagateshwar India".

{BRAND_CORE_BLOCK}

{_banned_block()}

LANGUAGE MIX:
- Psychology Angles, Cinematic Render, Visual Prompts → British/Indian Professional English.
- Meta Ad, Reels VO, Instagram/LinkedIn/Facebook caption, WhatsApp drip → URBAN HINGLISH (natural Devanagari-Latin blend like "Ashok Kumar sir ke factory se seedha aapke ghar tak — zero middleman"). NOT pidgin literal translation.

Tone: Authoritative, engineering-focused, hyper-local, zero-nonsense.

OUTPUT CONTRACT — emit ONLY the 8 delimited blocks below, in this exact order. Nothing before <PSYCHOLOGY_ANGLES>, nothing after </WHATSAPP_DRIP>.

<PSYCHOLOGY_ANGLES>
Three angles, one per line, each starting with the angle name in ALL CAPS followed by " — ":
Line 1: ANGLE A · STATUS — 2 sentences painting aspirational status win for an affluent buyer.
Line 2: ANGLE B · SPACE — 2 sentences on spatial / functional intelligence unlocked.
Line 3: ANGLE C · DURABILITY — 2 sentences on engineering permanence (BWP IS:710 + Hettich/Hafele + 45-day handover).
</PSYCHOLOGY_ANGLES>

<CINEMATIC_RENDER>
Exactly 4 lines. A 16:9 cinematic room walkthrough: camera movement, light temperature in Kelvin, materiality glimmers, and the last frame close-up on hardware or grain. British English.
</CINEMATIC_RENDER>

<VISUAL_PROMPTS>
Four numbered DSLR photography prompts, each on its own paragraph, each 55-85 words, each ending with the exact camera parameter block: "Shot on Sony A7IV, 24-70mm f/2.8 GM, ISO 200, 1/125s, Kelvin 4200K, Adobe RGB, RAW". Formats:
1. MASTER WIDE 16:9 — full-room reveal.
2. EYE-LEVEL 4:5 — human-height buyer POV.
3. MACRO DETAIL 16:9 — joint / hardware / grain close-up.
4. CANDID LIFESTYLE 4:5 — homeowner interacting naturally.
Reference the exact location + landmark in each prompt.
</VISUAL_PROMPTS>

<META_AD>
Full AIDA framework in Hinglish:
Headline: [<= 8 words, punchy Hinglish hook]
Attention: [1 line Hinglish shock/curiosity]
Interest: [2 lines Hinglish surfacing the challenge]
Desire: [2 lines Hinglish stacking USPs]
Action: [1 line Hinglish CTA including "Call Ashok Kumar sir — 7038437427"]
CTA Button: [3-4 words Hinglish]
</META_AD>

<REELS_SCRIPT>
A markdown-free HTML <table> with <thead>/<tbody> and columns exactly: Timestamp | Visual / B-roll | Kinetic Typography | Hinglish Voiceover. At least 6 rows covering 0-30 seconds of a high-retention reel. Kinetic typography words are ALL CAPS short bursts.
</REELS_SCRIPT>

<SOCIAL_POST>
Hinglish caption for Instagram + LinkedIn cross-post. 90-140 words with 3-5 interior emojis (no faces). Then a bulleted <ul> of 4 technical highlights (BWP IS:710, PUR edge banding, Hettich/Hafele, 45-day handover). End with EXACTLY 25 hashtags on the final line, single-spaced, segmented in this order: 6 location tags, 6 category tags, 6 craft tags (#BWPMarinePly #PURedgeBanding #HettichFittings #HafeleHardware #LaserAlignment #FactoryJoinery), 4 city macro tags, 3 brand tags (#ShriSagateshwarIndia #AshokKumar #45DayHandover).
</SOCIAL_POST>

<FB_POST>
Community-tone Hinglish discussion hook (60-90 words) targeting owners of newly-handed-over flats in the location, ending with an open question. Then a line "Search Tags:" followed by 8-10 comma-separated tags.
</FB_POST>

<WHATSAPP_DRIP>
Two dated Hinglish messages:
Day 1 — Awareness:
[3-5 lines Hinglish introducing Ashok Kumar sir, direct-factory promise, soft nudge to visit sagateshwar.in]
Day 3 — Closing Urgency:
[3-5 lines Hinglish naming the 45-day handover, current-month slot scarcity, ending with "Abhi call kariye — 7038437427"]
</WHATSAPP_DRIP>
"""


def _user_brief(category: str, location: str, landmark: str, challenge: str) -> str:
    return f"""Brief for a Pune execution.

Product / Feature: {category}
City / Sector: {location}, Pune
Local Landmark: {landmark}
Architectural Challenge / Trigger: {challenge}

Emit only the delimited blocks. No preface, no markdown fences."""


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


async def _run_gemini(system_msg: str, user_prompt: str, api_key: str) -> str:
    chat = LlmChat(
        api_key=api_key,
        session_id=f"sagateshwar-{uuid.uuid4()}",
        system_message=system_msg,
    ).with_model("gemini", "gemini-3.1-pro-preview")
    r = await chat.send_message(UserMessage(text=user_prompt))
    return _strip_markdown_leaks(r if isinstance(r, str) else str(r))


async def _resolve_api_key() -> str:
    settings_doc = await db.settings.find_one({"_id": "global"}, {"_id": 0}) or {}
    use_emergent = settings_doc.get("use_emergent_key", True)
    return EMERGENT_KEY if use_emergent else (settings_doc.get("gemini_api_key") or EMERGENT_KEY)


async def _resolve_brief(location: str, landmark_override: Optional[str], challenge: Optional[str]) -> tuple:
    landmarks = await _resolve_landmarks()
    landmark = (landmark_override or "").strip() or landmarks.get(location, f"{location} residential belt")
    challenge = (challenge or "").strip() or "Standard site-built cabinetry loses alignment within 18 months in Pune's monsoon humidity; homeowner needs a factory-precision, IS:710 BWP core solution that lasts a decade."
    return landmark, challenge


async def _generate_technical(category: str, location: str, landmark: str, challenge: str, image_urls: Optional[List[str]] = None) -> dict:
    api_key = await _resolve_api_key()
    raw = await _run_gemini(_system_technical(), _user_brief(category, location, landmark, challenge), api_key)
    landing = _sanitize_guardrails(_extract("LANDING_PAGE", raw))
    blog = _sanitize_guardrails(_extract("BLOG_POST", raw))
    gbp = _sanitize_guardrails(_extract("GBP_POST", raw))

    # ---- Parse Blogger sub-fields from the blog block ----
    def _match(label: str, block: str, tag: str = "p"):
        m = re.search(
            rf'{re.escape(label)}[^<]*</h3>\s*<{tag}[^>]*>(.*?)</{tag}>',
            block,
            re.IGNORECASE | re.DOTALL,
        )
        return re.sub(r'\s+', ' ', (m.group(1) if m else '')).strip()

    def _match_block(header_label: str, block: str, opening_tag: str, closing_tag: str) -> str:
        m = re.search(
            rf'<h3>[^<]*{re.escape(header_label)}[^<]*</h3>\s*(<{opening_tag}[^>]*>.*?</{closing_tag}>)',
            block,
            re.IGNORECASE | re.DOTALL,
        )
        return m.group(1).strip() if m else ''

    slug_val = _match("SLUG:", blog)
    blog_title = _match("POST TITLE:", blog, "h1") or _match("H1:", blog, "h1")
    blog_search_description = _match("SEARCH DESCRIPTION:", blog)
    blog_labels_raw = _match("LABELS:", blog)
    blog_image_seo = _match_block("IMAGE SEO", blog, "ol", "ol")
    blog_schema = _match_block("JSON-LD SCHEMA", blog, "pre", "pre")

    # Ensure at least one label starts with "Best " — if the model missed it, prepend a fallback
    labels = [x.strip() for x in blog_labels_raw.split(",") if x.strip()] if blog_labels_raw else []
    if labels and not any(x.lower().startswith("best ") for x in labels):
        labels = [f"Best {category} in {location}"] + labels
        labels = labels[:6]
    blog_labels = ", ".join(labels) if labels else None

    # Ensure search description contains the phone number — append if missing
    if blog_search_description and "7038437427" not in blog_search_description:
        appended = f"{blog_search_description} · 7038437427"
        blog_search_description = appended[:150]

    # Extract the article body (everything after ARTICLE header up to IMAGE SEO / JSON-LD / end)
    body_match = re.search(
        r'<h3>ARTICLE[^<]*</h3>\s*(.*?)(?=<h3>IMAGE SEO|<h3>JSON-LD SCHEMA|$)',
        blog,
        re.IGNORECASE | re.DOTALL,
    )
    blog_body = body_match.group(1).strip() if body_match else blog

    # ---- Enforce 2 in-flow anchor backlinks to sagateshwar.in inside the article body ----
    anchor_hrefs = re.findall(r'href="([^"]*sagateshwar\.in[^"]*)"', blog_body)
    if len(anchor_hrefs) < 2:
        loc_ctx = location
        cat_short = (category.split("·")[0] if "·" in category else category).strip().lower()
        syndication = (
            f'<p>For a factory walk-through of our '
            f'<a href="https://sagateshwar.in">{cat_short} factory in {loc_ctx}</a>, '
            f'connect with the master craftsman at <a href="https://sagateshwar.in">Shri Sagateshwar India</a>.</p>'
        )
        # Prepend before the final closing paragraph so it stays inline within the article flow
        blog_body = blog_body + "\n" + syndication

    # ---- Slug fallback with "best-" prefix enforcement ----
    slug = (slug_val or "").lower()
    if not slug:
        cat_part = re.sub(r"[^a-z0-9]+", "-", category.lower()).strip("-")
        loc_part = re.sub(r"[^a-z0-9]+", "-", location.lower()).strip("-")
        slug = f"best-{cat_part}-{loc_part}-pune"
    slug = re.sub(r"[^a-z0-9-]+", "-", slug).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)
    if not slug.startswith("best-"):
        slug = f"best-{slug}"
    slug = slug[:80]

    if not blog or not gbp:
        raise HTTPException(status_code=502, detail="Technical batch was incomplete. Please retry.")

    featured = (image_urls or [None])[0]
    hero_alt = f"{category} executed by Shri Sagateshwar India in {location}, Pune"
    blog = _inject_hero_image(blog, featured, hero_alt)
    blog_body = _inject_hero_image(blog_body, featured, hero_alt)
    blogger_permalink = f"{BRAND_SITE}/{slug}" if slug else None

    # ---- GBP-Blogger syndication CTA (append if missing) ----
    if gbp and "read the complete technical guide" not in gbp.lower():
        gbp = gbp.rstrip() + "\n\nRead the complete technical guide here: [Paste your Blogger Post URL]"

    return {
        "blog_html": blog,
        "gbp_update": gbp,
        "landing_page": landing or None,
        "slug": slug,
        "featured_image_url": featured,
        "blogger_permalink": blogger_permalink,
        "blog_title": blog_title or None,
        "blog_search_description": blog_search_description or None,
        "blog_labels": blog_labels or None,
        "blog_body": blog_body or None,
        "blog_image_seo": blog_image_seo or None,
        "blog_schema": blog_schema or None,
    }


async def _generate_creative(category: str, location: str, landmark: str, challenge: str) -> dict:
    api_key = await _resolve_api_key()
    raw = await _run_gemini(_system_creative(), _user_brief(category, location, landmark, challenge), api_key)
    psychology = _sanitize_guardrails(_extract("PSYCHOLOGY_ANGLES", raw))
    cinematic = _sanitize_guardrails(_extract("CINEMATIC_RENDER", raw))
    visual_prompts = _sanitize_guardrails(_extract("VISUAL_PROMPTS", raw))
    meta_ad = _sanitize_guardrails(_extract("META_AD", raw))
    reels = _sanitize_guardrails(_extract("REELS_SCRIPT", raw))
    social = _sanitize_guardrails(_extract("SOCIAL_POST", raw))
    fb_post = _sanitize_guardrails(_extract("FB_POST", raw))
    whatsapp = _sanitize_guardrails(_extract("WHATSAPP_DRIP", raw))

    if not social:
        raise HTTPException(status_code=502, detail="Creative batch was incomplete. Please retry.")

    return {
        "psychology_angles": psychology or None,
        "cinematic_render": cinematic or None,
        "visual_prompts": visual_prompts or None,
        "meta_ad": meta_ad or None,
        "reels_script": reels or None,
        "social_caption": social,
        "facebook_post": fb_post or None,
        "whatsapp_drip": whatsapp or None,
    }


async def _gemini_generate(
    category: str,
    location: str,
    image_urls: Optional[List[str]] = None,
    landmark_override: Optional[str] = None,
    challenge: Optional[str] = None,
) -> GeneratedAssets:
    """Kept for internal / non-frontend callers. Frontend uses the split endpoints for ingress-safety."""
    landmark, challenge = await _resolve_brief(location, landmark_override, challenge)
    tech, creative = await asyncio.gather(
        _generate_technical(category, location, landmark, challenge, image_urls),
        _generate_creative(category, location, landmark, challenge),
    )
    return GeneratedAssets(
        blog_html=tech["blog_html"],
        gbp_update=tech["gbp_update"],
        social_caption=creative["social_caption"],
        slug=tech["slug"],
        featured_image_url=tech["featured_image_url"],
        blogger_permalink=tech["blogger_permalink"],
        landing_page=tech["landing_page"],
        blog_title=tech.get("blog_title"),
        blog_search_description=tech.get("blog_search_description"),
        blog_labels=tech.get("blog_labels"),
        blog_body=tech.get("blog_body"),
        blog_image_seo=tech.get("blog_image_seo"),
        blog_schema=tech.get("blog_schema"),
        psychology_angles=creative["psychology_angles"],
        cinematic_render=creative["cinematic_render"],
        visual_prompts=creative["visual_prompts"],
        meta_ad=creative["meta_ad"],
        reels_script=creative["reels_script"],
        facebook_post=creative["facebook_post"],
        whatsapp_drip=creative["whatsapp_drip"],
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
        assets = await _gemini_generate(
            category,
            req.location,
            req.image_urls,
            landmark_override=req.landmark,
            challenge=req.challenge,
        )
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Generation failed")
        raise HTTPException(status_code=502, detail=f"Generation failed: {e}")
    return assets


@api_router.post("/generate/technical")
async def generate_technical(req: GenerateRequest):
    """Landing Page + Blog Post + GBP — kept under the ingress upstream timeout."""
    category = _validate_category(req.category)
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    landmark, challenge = await _resolve_brief(req.location, req.landmark, req.challenge)
    try:
        return await _generate_technical(category, req.location, landmark, challenge, req.image_urls)
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Technical generation failed")
        raise HTTPException(status_code=502, detail=f"Technical batch failed: {e}")


@api_router.post("/generate/creative")
async def generate_creative(req: GenerateRequest):
    """Psychology + Cinematic + Visual Prompts + Meta Ad + Reels + Social + FB + WhatsApp — parallel with /technical."""
    category = _validate_category(req.category)
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    landmark, challenge = await _resolve_brief(req.location, req.landmark, req.challenge)
    try:
        return await _generate_creative(category, req.location, landmark, challenge)
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Creative generation failed")
        raise HTTPException(status_code=502, detail=f"Creative batch failed: {e}")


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
