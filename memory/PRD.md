# Shri Sagateshwar India — Marketing Command Dashboard

## Original Problem Statement
Full-stack Marketing Command Dashboard for interior design brand 'Shri Sagateshwar India' (Owner: Ashok Kumar, +91 7038437427, sagateshwar.in). Luxury dark mode UI with gold accents; image uploader, category + Pune-location dropdowns, one-click Gemini generation of three assets (SEO blog HTML with pricing table + tel CTA, ~100-word GBP update, IG/FB caption with 15 localized Pune hashtags), mocked publish actions (Blogger / GBP / Meta), and campaign history with duplicate detection.

## User Choices (2026-02-01)
- Gemini via Emergent Universal Key (`EMERGENT_LLM_KEY`, model `gemini-3.1-pro-preview`)
- Publishing: MOCKED — stored to Mongo, success toast
- Auth: NONE (single-user internal tool)
- Image storage: Emergent Object Storage
- Palette: charcoal #0A0A0A + warm gold #D4AF37

## Architecture
- **Backend**: FastAPI (`/app/backend/server.py`), MongoDB via motor, `emergentintegrations` for Gemini, Emergent Object Storage for images
  - Endpoints (all `/api` prefixed): `config`, `upload`, `files/{id}`, `generate`, `campaigns`, `campaigns/duplicate-check`, `publish`, `stats`, `settings`
- **Frontend**: React + React Router + Shadcn UI + Phosphor Icons + sonner toasts
  - Pages: `Dashboard` (Command Deck), `History` (Ledger), `Settings`
  - Fonts: Playfair Display (headings) + Manrope (body)
- **Brand Guardrails** enforced in system prompt + regex post-processing (whole-word swaps for prohibited terms).

## Implemented (2026-02-01)
- Backend endpoints (all tested passing)
- Real Gemini generation with brand system prompt, delimiter parsing, markdown-fence stripping, prohibited-word sanitizer
- Real image upload → Emergent Object Storage → DB reference
- Mock publish flow storing timestamped campaigns
- Duplicate campaign detection (30-day rolling window per category+location)
- Luxury dashboard UI, campaign history with view dialog, settings page with Emergent-key toggle
- data-testid coverage on every interactive element

## Implemented (2026-02-02)
- **Social Media & Publishing Profiles hub**
  - Settings: `blogger_url`, `instagram_url`, `facebook_url` fields with dedicated "Save Social Links" card (persisted via existing `POST /api/settings`)
  - `Settings` Pydantic model extended with three new optional URL fields
  - `GeneratedPreview` now fetches settings on mount and renders:
    - Blog tab → 🚀 "Open Blogger to Publish" button (falls back to blogger.com) + "Copy HTML" button
    - Meta tab → "Open Instagram" (IG gradient) + "Open Facebook Page" (FB blue) buttons + "Copy Caption & Hashtags" button
  - URLs persist in MongoDB, survive reloads — one-time paste
  - Verified: POST/GET `/api/settings` roundtrip, Settings UI renders and persists all 3 URLs

## Implemented (2026-02-03) — CMO 11-Asset Pipeline
- **Backend prompt engine rewritten** for the CMO/Local-SEO-Architect/Behavioural-Psychologist persona:
  - New brand profile (Ashok Kumar · 7038437427 · Sagateshwar@gmail.com · sagateshwar.in)
  - 5 Core USPs (Zero-Tolerance Master Joinery · 45-Day Handover · Direct Factory-to-Site Laser Alignment · IS:710 BWP Marine-Grade Cores · Hettich/Hafele)
  - Extended banned-word list (added "jugaad")
  - Bilingual output: Professional English for technical assets, Urban Hinglish for conversational
- **Two split endpoints** (`/api/generate/technical` + `/api/generate/creative`) firing in parallel from the frontend to stay under the 60s ingress upstream timeout — each batch runs one Gemini call independently
  - Technical batch → Landing Page (H1, meta, LSI, 300-word body, JSON-LD Schema), Blog Post (450-word), GBP Post (+Q&A)
  - Creative batch → Psychology Angles, Cinematic Render, 4 Whisk/MJ DSLR Prompts, Meta AIDA Ad, Reels Table, IG/LinkedIn Post, Facebook Community Post, WhatsApp Drip
- **GenerateRequest** extended with `landmark` + `challenge`
- **GeneratedAssets** extended with `psychology_angles`, `cinematic_render`, `visual_prompts`, `landing_page`, `meta_ad`, `reels_script`, `facebook_post`, `whatsapp_drip`
- **Dashboard** — new Local Landmark input + Architectural Challenge textarea (both required); pickFromHeatmap auto-suggests the landmark from Settings
- **GeneratedPreview** rewritten with 11 horizontally-scrollable tabs (Strategy · Cinematic · Visual Prompts · Landing Page · Blog · GBP · Meta Ad · Reels · IG/LinkedIn · Facebook · WhatsApp)
- Verified end-to-end via UI: all 11 tabs render, generation flows through split endpoints, "11-asset CMO pack ready" toast fires, Blogger/IG/FB action buttons live on their respective tabs

## Implemented (2026-02-03 — Blogger Metadata Box)
- BLOG_POST prompt block extended with explicit `POST TITLE`, `SEARCH DESCRIPTION` (<150 chars, must contain 7038437427), and `LABELS` (exactly 6 comma-separated LSI keywords, at least one starting with "Best ")
- `GeneratedAssets` gains `blog_title`, `blog_search_description`, `blog_labels`, `blog_body`
- Backend post-processing enforces the rules: appends "· 7038437427" if the model missed the phone, prepends `Best {category} in {location}` if the "Best" label is missing
- Blog tab now shows a dedicated "Blogger Metadata Box" above the article body with Post Title / Search Description / Labels / Permalink Slug — each with a Copy button, live helper text ("143 / 150 chars · 7038437427 ✓", "6 labels · \"Best\" modifier ✓"), and label chips (the "Best" chip highlighted in gold with a ★)
- Verified with real Gemini output: 143-char description with phone, 6 labels including "Best Modular Kitchen in Ravet"

## Implemented (2026-02-03 — Blogger SEO Deep Package)
- **Slug format** now enforced as `best-<product-slug>-<location-slug>-pune` (backend prefixes `best-` if the model missed it)
- **On-Page SEO Architecture** in the article body:
  - H2 for core sections, H3 for technical sub-sections (no `<p><strong>` header substitutes)
  - Exactly 2 in-flow anchor links to `https://sagateshwar.in` — one transactional geo anchor (e.g., "modular kitchen factory in Ravet"), one brand anchor ("Shri Sagateshwar India"). If missing, backend injects a syndication footer.
- **Image SEO** new field `blog_image_seo`: 4 recommended .webp filenames + keyword-loaded Alt Tags rendered in the Metadata Box with a Copy button
- **JSON-LD Schema** new field `blog_schema`: Article + LocalBusiness `@graph` pre-formatted for direct paste into Blogger HTML view, rendered in the Metadata Box with a "Copy" that strips `<pre>`/HTML entities to give clean pasteable JSON-LD
- **GBP-Blogger Syndication**: Backend appends `Read the complete technical guide here: [Paste your Blogger Post URL]` to every GBP post if missing
- Verified with real Gemini call to Ravet parallel kitchen: slug `best-parallel-modular-kitchen-ravet-pune`, 4 image SEO recs, valid schema, 3 sagateshwar.in anchors in body, GBP syndication CTA appended

## Implemented (2026-02-03 — Chrome Extension + Live URL Swap)
- **Blogger Autofill Chrome extension** (Manifest V3) shipped as a downloadable ZIP from Settings:
  - `/app/blogger-autofill-extension/` folder: manifest.json, content.js (best-effort Title auto-paint + copy-assist overlay for Search Description, Labels, Slug, JSON-LD Schema, Image SEO), content.css (luxury gold overlay UI matching brand), popup.html with 3-step install guide, icon16/48/128.png (gold "S" crest generated via PIL), README.md
  - Backend endpoint `GET /api/blogger-extension.zip` packages the folder on the fly (StreamingResponse, ZIP_DEFLATED)
  - Extension runs only on `blogger.com` post-edit pages; reads clipboard on click; magic marker `__sagateshwar_v1__` prevents spurious triggers
  - Verified: manifest valid MV3, content.js syntax clean, all 8 files intact, ZIP served with `application/zip` content type
- **Blog Post tab** — new "Copy for Extension" button (gold outline) that packages Title/Search Description/Labels/Slug/JSON-LD Schema/Image SEO into a single JSON blob for clipboard hand-off. Verified end-to-end: clipboard payload contains all fields with the magic marker
- **Settings page** — new "Blogger Autofill · Chrome Companion" card with Download button and 3-step Load Unpacked guide
- **GBP tab — Live Blogger URL swap**: `blogger_last_post_url` added to the `Settings` model. GBP tab renders an inline URL input; typing live-swaps every `[Paste your Blogger Post URL]` placeholder in the rendered GBP text; blur persists to Settings so the URL is reused across reloads. Copy Post Text button always copies the substituted version. Verified: placeholder swap works, "✓ Placeholder swapped" status shows, URL persists to Mongo

## Implemented (2026-02-03 — PWA Support)
- `public/manifest.json` — name "Shri Design Hub · Sagateshwar India", short_name "ShriDesign", background/theme `#000000`, display `standalone`, 3 icons (192, 512, maskable-512)
- `public/sw.js` service worker — cache-first for static assets, network-first for navigations with offline shell fallback, `/api/*` never cached
- Icons generated via PIL (gold "S" on black, 192 / 512 / maskable-512 / 180 apple-touch)
- `index.html` updated — manifest linked, apple-touch-icon linked, apple-mobile-web-app metas added, `<title>` set to "Shri Design Hub · Sagateshwar India"
- `index.js` registers the service worker on window load
- Verified in browser: SW active with scope `/`, manifest parsed with all fields, theme-color meta `#000000`, app remains fully functional

## Personas
- **Primary**: Ashok Kumar (owner) — publishes 1 campaign per completed site
- **Future**: Sales lead — could reuse history for follow-up outreach

## Backlog / Next Phase
- **P1** — Real Blogger + GBP + Meta Graph API integrations (currently mocked)
- **P1** — Attach uploaded photos to Blogger/Meta payloads once real APIs land
- **P2** — Lead capture form on generated blog output
- **P2** — Auto-schedule publish at optimal Pune-audience hours
- **P2** — WhatsApp Business broadcast channel
- **P3** — Multi-user auth if the tool leaves the owner's device
