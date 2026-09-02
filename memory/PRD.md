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
