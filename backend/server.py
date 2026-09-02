import os
import re
import uuid
import logging
import asyncio
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Optional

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


CATEGORIES = [
    "Acoustic Slatted TV Unit",
    "Anti-Scratch Acrylic Kitchen",
    "Fluted Glass Wardrobe",
    "Minimalist Cove False Ceiling",
    "Space-Saving Murphy Bed",
]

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


# ---------------- Models ----------------
class ImageAsset(BaseModel):
    id: str
    url: str
    filename: str


class GenerateRequest(BaseModel):
    category: str
    location: str


class GeneratedAssets(BaseModel):
    blog_html: str
    gbp_update: str
    social_caption: str
    slug: str = ""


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
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Settings(BaseModel):
    gemini_api_key: Optional[str] = None
    use_emergent_key: bool = True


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
    return {"categories": CATEGORIES, "locations": LOCATIONS}


# ---- Settings ----
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    doc = await db.settings.find_one({"_id": "global"}, {"_id": 0})
    if not doc:
        return Settings()
    return Settings(**doc)


@api_router.post("/settings", response_model=Settings)
async def save_settings(s: Settings):
    await db.settings.update_one({"_id": "global"}, {"$set": s.model_dump()}, upsert=True)
    return s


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

GBP RULES: 90-110 words, one paragraph, warm-local voice, references the location + landmark cue, one soft CTA to call +91 70384 37427.

SOCIAL RULES: 60-90 words with 2-4 line breaks and 3-5 interior/design emojis (no faces, no robots). Last line MUST be exactly 15 hashtags separated by single spaces, mixing #{{LocationNoSpaces}}Interiors, #PuneInteriors, category tag, craft tags (#BWPMarinePly #HettichFittings #FactoryJoinery), and landmark tags.

SLUG RULES: lowercase kebab-case English, 45-70 chars, no stop words except natural connectors, ends with the location. Format: "<category-keywords>-cost-<location-lowercased>-pune". Example: "minimalist-cove-false-ceiling-cost-moshi-pune".
"""


def _build_user_prompt(category: str, location: str):
    landmark = LOCATION_LANDMARKS.get(location, f"{location} residential belt")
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
[single warm-local paragraph, 90-110 words, references {location} and its landmark cue, one soft CTA to +91 70384 37427]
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


async def _gemini_generate(category: str, location: str) -> GeneratedAssets:
    settings_doc = await db.settings.find_one({"_id": "global"}, {"_id": 0}) or {}
    use_emergent = settings_doc.get("use_emergent_key", True)
    api_key = EMERGENT_KEY if use_emergent else (settings_doc.get("gemini_api_key") or EMERGENT_KEY)

    chat = LlmChat(
        api_key=api_key,
        session_id=f"sagateshwar-{uuid.uuid4()}",
        system_message=_build_system_prompt(),
    ).with_model("gemini", "gemini-3.1-pro-preview")

    resp = await chat.send_message(UserMessage(text=_build_user_prompt(category, location)))
    raw = _strip_markdown_leaks(resp if isinstance(resp, str) else str(resp))

    blog = _sanitize_guardrails(_extract("BLOG_HTML", raw))
    gbp = _sanitize_guardrails(_extract("GBP_UPDATE", raw))
    social = _sanitize_guardrails(_extract("SOCIAL_CAPTION", raw))
    slug = _extract("SLUG", raw).strip().lower()
    # Fallback slug if model omits it
    if not slug:
        cat_part = re.sub(r"[^a-z0-9]+", "-", category.lower()).strip("-")
        loc_part = re.sub(r"[^a-z0-9]+", "-", location.lower()).strip("-")
        slug = f"{cat_part}-cost-{loc_part}-pune"
    # Sanitize slug: kebab-case, strip disallowed chars
    slug = re.sub(r"[^a-z0-9-]+", "-", slug).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)[:80]

    if not blog or not gbp or not social:
        raise HTTPException(status_code=502, detail="AI response was incomplete. Please retry.")

    return GeneratedAssets(blog_html=blog, gbp_update=gbp, social_caption=social, slug=slug)


@api_router.post("/generate", response_model=GeneratedAssets)
async def generate_assets(req: GenerateRequest):
    if req.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    try:
        assets = await _gemini_generate(req.category, req.location)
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
    if req.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    if req.location not in LOCATIONS:
        raise HTTPException(status_code=400, detail="Invalid location")
    if not req.channels:
        raise HTTPException(status_code=400, detail="Select at least one channel")

    # Simulate publish latency per channel
    await asyncio.sleep(0.4)

    campaign = Campaign(
        category=req.category,
        location=req.location,
        channels=req.channels,
        assets=req.assets,
        image_ids=req.image_ids,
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
    return {"total_campaigns": total, "by_channel": by_channel, "total_images": images}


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
