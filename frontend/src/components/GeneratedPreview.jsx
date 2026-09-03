import { useState, useEffect } from "react";
import axios from "axios";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Copy,
  Check,
  Code,
  Storefront,
  InstagramLogo,
  FacebookLogo,
  DownloadSimple,
  Image as ImageIcon,
  Rocket,
  Brain,
  FilmSlate,
  Camera,
  Globe,
  Megaphone,
  VideoCamera,
  WhatsappLogo,
  PuzzlePiece,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { API } from "@/lib/constants";

function CopyButton({ text, testid, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(text || "");
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={doCopy}
      data-testid={testid}
      className="border-[#2A2A2A] text-[#F5F5F5] hover:bg-[#141414] hover:text-[#D4AF37] hover:border-[#D4AF37]"
    >
      {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}
      <span className="ml-1.5 text-xs">{copied ? "Copied" : label}</span>
    </Button>
  );
}

async function downloadImage(url, filename) {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename || "sagateshwar-photo.jpg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    toast.error("Download failed");
  }
}

/** Section header with copy button + optional right-side action */
function SectionHead({ eyebrow, sub, copyText, copyTestid, copyLabel = "Copy", right }) {
  return (
    <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
      <div>
        <div className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">{eyebrow}</div>
        {sub && <div className="text-xs text-[#7a7a7a] mt-1">{sub}</div>}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {right}
        {copyText != null && (
          <CopyButton text={copyText} testid={copyTestid} label={copyLabel} />
        )}
      </div>
    </div>
  );
}

/** Single-line labelled metadata field with copy + optional helper + optional chips */
function MetaField({ label, value, placeholder, copyTestid, testid, helper, mono, chips }) {
  const hasValue = Boolean(value);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">{label}</div>
        <CopyButton text={value || ""} testid={copyTestid} />
      </div>
      <div
        className={`rounded border border-[#2A2A2A] bg-[#141414] px-3 py-2 text-sm ${
          hasValue ? "text-[#F5F5F5]" : "text-[#5a5a5a] italic"
        } ${mono ? "font-mono text-xs" : ""} break-words`}
        data-testid={testid}
      >
        {hasValue ? value : placeholder || "—"}
      </div>
      {chips && chips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5" data-testid={`${testid}-chips`}>
          {chips.map((c, i) => {
            const isBest = c.toLowerCase().startsWith("best ");
            return (
              <span
                key={i}
                className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  isBest
                    ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#F0C84B]"
                    : "border-[#2A2A2A] bg-[#0f0f0f] text-[#a0a0a0]"
                }`}
              >
                {isBest && <span className="mr-1 text-[9px]">★</span>}
                {c}
              </span>
            );
          })}
        </div>
      )}
      {helper && (
        <div className="mt-1.5 text-[10px] text-[#7a7a7a]" data-testid={`${testid}-helper`}>
          {helper}
        </div>
      )}
    </div>
  );
}

/** Plain-text container (whitespace preserved) */
function PlainBlock({ text, testid }) {
  return (
    <div
      className="rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-6 whitespace-pre-wrap leading-relaxed text-[#C7C7C7] text-sm fade-in"
      data-testid={testid}
    >
      {text || <span className="text-[#7a7a7a] italic">Not generated for this run.</span>}
    </div>
  );
}

/** HTML container */
function HtmlBlock({ html, testid, maxH = "520px" }) {
  return (
    <div
      className={`blog-preview rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-6 overflow-y-auto fade-in`}
      style={{ maxHeight: maxH }}
      data-testid={testid}
      dangerouslySetInnerHTML={{ __html: html || "<em style='color:#7a7a7a'>Not generated for this run.</em>" }}
    />
  );
}

const TAB_STYLE =
  "data-[state=active]:bg-[#D4AF37] data-[state=active]:text-[#0A0A0A] text-[#a0a0a0] text-[11px] gap-1.5 px-3 py-2 whitespace-nowrap";

export default function GeneratedPreview({ assets, images = [], category, location }) {
  const [socialLinks, setSocialLinks] = useState({
    blogger_url: "",
    instagram_url: "",
    facebook_url: "",
  });
  const [bloggerPostUrl, setBloggerPostUrl] = useState("");
  const [savingUrl, setSavingUrl] = useState(false);

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then(({ data }) => {
        setSocialLinks({
          blogger_url: data.blogger_url || "",
          instagram_url: data.instagram_url || "",
          facebook_url: data.facebook_url || "",
        });
        setBloggerPostUrl(data.blogger_last_post_url || "");
      })
      .catch(() => {});
  }, []);

  const persistPostUrl = async (url) => {
    setSavingUrl(true);
    try {
      const { data: current } = await axios.get(`${API}/settings`);
      await axios.post(`${API}/settings`, {
        ...current,
        blogger_last_post_url: url || null,
      });
    } catch {
      /* soft-fail — the swap still works in-memory */
    } finally {
      setSavingUrl(false);
    }
  };

  // Live-substitute the [Paste your Blogger Post URL] placeholder in the GBP text
  const gbpRendered = (() => {
    const raw = assets.gbp_update || "";
    if (!bloggerPostUrl.trim()) return raw;
    return raw.replace(/\[Paste your Blogger Post URL\]/gi, bloggerPostUrl.trim());
  })();

  const openLink = (url, fallback, label) => {
    const target = (url || "").trim() || fallback;
    if (!url) {
      toast.info(`Tip: Save your ${label} URL in Settings for one-tap publishing`);
    }
    window.open(target, "_blank", "noopener,noreferrer");
  };

  const copyForExtension = async () => {
    const payload = {
      __sagateshwar_v1__: true,
      title: assets.blog_title || "",
      search_description: assets.blog_search_description || "",
      labels: assets.blog_labels || "",
      slug: assets.slug || "",
      schema_html: (assets.blog_schema || "")
        .replace(/^<pre[^>]*>/i, "")
        .replace(/<\/pre>$/i, "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&")
        .trim(),
      image_seo: (assets.blog_image_seo || "")
        .replace(/<\/li>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/\n{2,}/g, "\n")
        .trim(),
      generated_at: new Date().toISOString(),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      toast.success("Metadata copied — open Blogger and click the Sagateshwar Autofill button");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <Tabs defaultValue="blog" className="w-full">
      <div className="overflow-x-auto -mx-1 pb-1">
        <TabsList className="bg-[#0f0f0f] border border-[#2A2A2A] p-1 h-auto rounded-md inline-flex w-max">
          <TabsTrigger value="strategy" data-testid="tab-strategy" className={TAB_STYLE}>
            <Brain size={13} weight="bold" /> Strategy
          </TabsTrigger>
          <TabsTrigger value="cinematic" data-testid="tab-cinematic" className={TAB_STYLE}>
            <FilmSlate size={13} weight="bold" /> Cinematic
          </TabsTrigger>
          <TabsTrigger value="visual" data-testid="tab-visual" className={TAB_STYLE}>
            <Camera size={13} weight="bold" /> Visual Prompts
          </TabsTrigger>
          <TabsTrigger value="landing" data-testid="tab-landing" className={TAB_STYLE}>
            <Globe size={13} weight="bold" /> Landing Page
          </TabsTrigger>
          <TabsTrigger value="blog" data-testid="tab-blog" className={TAB_STYLE}>
            <Code size={13} weight="bold" /> Blog Post
          </TabsTrigger>
          <TabsTrigger value="gbp" data-testid="tab-gbp" className={TAB_STYLE}>
            <Storefront size={13} weight="bold" /> GBP Post
          </TabsTrigger>
          <TabsTrigger value="ad" data-testid="tab-ad" className={TAB_STYLE}>
            <Megaphone size={13} weight="bold" /> Meta Ad
          </TabsTrigger>
          <TabsTrigger value="reels" data-testid="tab-reels" className={TAB_STYLE}>
            <VideoCamera size={13} weight="bold" /> Reels
          </TabsTrigger>
          <TabsTrigger value="social" data-testid="tab-social" className={TAB_STYLE}>
            <InstagramLogo size={13} weight="bold" /> IG / LinkedIn
          </TabsTrigger>
          <TabsTrigger value="fb" data-testid="tab-fb" className={TAB_STYLE}>
            <FacebookLogo size={13} weight="bold" /> Facebook
          </TabsTrigger>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp" className={TAB_STYLE}>
            <WhatsappLogo size={13} weight="bold" /> WhatsApp
          </TabsTrigger>
        </TabsList>
      </div>

      {/* 1. Strategy — Psychology Angles */}
      <TabsContent value="strategy" className="mt-5">
        <SectionHead
          eyebrow="Psychology Archetype Mapping"
          sub="3 distinct buyer angles — pick one, remix or A/B test"
          copyText={assets.psychology_angles}
          copyTestid="copy-psychology"
        />
        <PlainBlock text={assets.psychology_angles} testid="preview-psychology" />
      </TabsContent>

      {/* 2. Cinematic Render */}
      <TabsContent value="cinematic" className="mt-5">
        <SectionHead
          eyebrow="Cinematic Visual Render · 16:9"
          sub="4-line room walkthrough — hand to your videographer or Sora"
          copyText={assets.cinematic_render}
          copyTestid="copy-cinematic"
        />
        <PlainBlock text={assets.cinematic_render} testid="preview-cinematic" />
      </TabsContent>

      {/* 3. Visual Prompts */}
      <TabsContent value="visual" className="mt-5">
        <SectionHead
          eyebrow="Whisk / Midjourney DSLR Prompts"
          sub="Sony A7IV parameters baked in — paste directly into Whisk Lab or Midjourney"
          copyText={assets.visual_prompts}
          copyTestid="copy-visual"
        />
        <PlainBlock text={assets.visual_prompts} testid="preview-visual" />
      </TabsContent>

      {/* 4. Landing Page */}
      <TabsContent value="landing" className="mt-5">
        <SectionHead
          eyebrow="Static SEO Landing Page"
          sub="Slug · H1 · Meta · 5 LSI · 300-word body · JSON-LD Schema"
          copyText={assets.landing_page}
          copyTestid="copy-landing"
          copyLabel="Copy HTML"
        />
        <HtmlBlock html={assets.landing_page} testid="preview-landing" />
      </TabsContent>

      {/* 5. Blog Post — anchor for Blogger publish */}
      <TabsContent value="blog" className="mt-5">
        <SectionHead
          eyebrow="Technical SEO Blog Post"
          sub="450-word deep-dive · material physics · PUR banding · Hettich/Hafele"
          copyText={assets.blog_body || assets.blog_html}
          copyTestid="copy-blog"
          copyLabel="Copy HTML"
          right={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={copyForExtension}
                data-testid="copy-for-extension-btn"
                className="border-[#D4AF37]/60 text-[#D4AF37] hover:bg-[#D4AF37]/10 hover:text-[#F0C84B] font-semibold h-9 px-3"
              >
                <PuzzlePiece size={14} weight="fill" />
                <span className="ml-1.5 text-xs">Copy for Extension</span>
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  openLink(socialLinks.blogger_url, "https://www.blogger.com/", "Blogger")
                }
                data-testid="open-blogger-btn"
                className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold h-9 px-3"
              >
                <Rocket size={14} weight="fill" />
                <span className="ml-1.5 text-xs">Open Blogger to Publish</span>
              </Button>
            </>
          }
        />

        {/* Blogger Metadata Box — Post Title · Search Description · Labels */}
        <div
          className="mb-4 rounded-md border border-[#D4AF37]/50 bg-[#0f0f0f] overflow-hidden"
          data-testid="blogger-metadata-box"
        >
          <div className="px-4 py-2.5 bg-[#141414] border-b border-[#2A2A2A] flex items-center gap-2">
            <Rocket size={12} weight="fill" className="text-[#D4AF37]" />
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] font-semibold">
              Blogger Metadata · paste into the post editor
            </span>
          </div>

          <div className="p-4 space-y-4">
            {/* Post Title */}
            <MetaField
              label="Post Title"
              value={assets.blog_title || ""}
              placeholder="AI did not return a title — retry or fill manually"
              copyTestid="copy-blog-title"
              testid="blog-title-value"
            />

            {/* Search Description */}
            <MetaField
              label="Search Description"
              value={assets.blog_search_description || ""}
              placeholder="AI did not return a search description — retry or fill manually"
              copyTestid="copy-blog-search-description"
              testid="blog-search-description-value"
              helper={
                assets.blog_search_description
                  ? `${assets.blog_search_description.length} / 150 chars${
                      assets.blog_search_description.includes("7038437427") ? " · 7038437427 ✓" : " · missing phone ⚠"
                    }`
                  : null
              }
            />

            {/* Labels */}
            <MetaField
              label="Labels · 6 LSI keywords"
              value={assets.blog_labels || ""}
              placeholder="AI did not return labels — retry or fill manually"
              copyTestid="copy-blog-labels"
              testid="blog-labels-value"
              helper={
                assets.blog_labels
                  ? (() => {
                      const arr = assets.blog_labels.split(",").map((s) => s.trim()).filter(Boolean);
                      const hasBest = arr.some((s) => s.toLowerCase().startsWith("best "));
                      return `${arr.length} label${arr.length === 1 ? "" : "s"} · ${
                        hasBest ? "\"Best\" modifier ✓" : "\"Best\" modifier missing ⚠"
                      }`;
                    })()
                  : null
              }
              chips={
                assets.blog_labels
                  ? assets.blog_labels
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : []
              }
            />

            {/* Slug */}
            {assets.slug && (
              <MetaField
                label="Permalink Slug"
                value={assets.slug}
                copyTestid="copy-slug"
                testid="blog-slug-value"
                mono
              />
            )}

            {/* Image SEO Recommendations */}
            {assets.blog_image_seo && (
              <div data-testid="blog-image-seo-block">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                    Image SEO · Filenames & Alt Tags
                  </div>
                  <CopyButton
                    text={(assets.blog_image_seo || "")
                      .replace(/<[^>]+>/g, " ")
                      .replace(/\s+/g, " ")
                      .trim()}
                    testid="copy-blog-image-seo"
                  />
                </div>
                <div
                  className="image-seo-list rounded border border-[#2A2A2A] bg-[#141414] px-4 py-3 text-xs text-[#C7C7C7] leading-relaxed"
                  data-testid="blog-image-seo-value"
                  dangerouslySetInnerHTML={{ __html: assets.blog_image_seo }}
                />
                <div className="mt-1.5 text-[10px] text-[#7a7a7a]">
                  Rename each on-site photo before upload — Google Images ranks the filename first.
                </div>
              </div>
            )}

            {/* JSON-LD Schema */}
            {assets.blog_schema && (
              <div data-testid="blog-schema-block">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                    JSON-LD Schema · Article + LocalBusiness
                  </div>
                  <CopyButton
                    text={(assets.blog_schema || "")
                      .replace(/^<pre[^>]*>/i, "")
                      .replace(/<\/pre>$/i, "")
                      .replace(/&lt;/g, "<")
                      .replace(/&gt;/g, ">")
                      .replace(/&amp;/g, "&")
                      .trim()}
                    testid="copy-blog-schema"
                  />
                </div>
                <div
                  className="rounded border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-[11px] text-[#7a9a7a] font-mono max-h-56 overflow-y-auto"
                  data-testid="blog-schema-value"
                  dangerouslySetInnerHTML={{ __html: assets.blog_schema }}
                />
                <div className="mt-1.5 text-[10px] text-[#7a7a7a]">
                  Paste inside Blogger → HTML view (right before the closing content) for rich-snippet eligibility.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Post Body */}
        <div className="mb-2 text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a]">
          Post Body Content
        </div>
        <HtmlBlock html={assets.blog_body || assets.blog_html} testid="preview-blog" />
      </TabsContent>

      {/* 6. GBP Post */}
      <TabsContent value="gbp" className="mt-5">
        <SectionHead
          eyebrow="Google Business Profile Update"
          sub="90-word local post + 1 Q&A pair + Blogger syndication CTA"
          copyText={gbpRendered}
          copyTestid="copy-gbp"
          copyLabel="Copy Post Text"
        />

        {/* Live Blogger URL input — swaps [Paste your Blogger Post URL] on the fly */}
        <div
          className="mb-4 rounded-md border border-[#D4AF37]/40 bg-[#0f0f0f] p-4"
          data-testid="blogger-url-swap-box"
        >
          <div className="flex items-center gap-2 mb-2">
            <Rocket size={12} weight="fill" className="text-[#D4AF37]" />
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] font-semibold">
              Live Blogger URL · Auto-Swaps Placeholder
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={bloggerPostUrl}
              onChange={(e) => setBloggerPostUrl(e.target.value)}
              onBlur={() => persistPostUrl(bloggerPostUrl.trim())}
              placeholder="Paste the published Blogger post URL here — e.g., https://sagateshwar.blogspot.com/2026/02/best-parallel-modular-kitchen-ravet-pune.html"
              data-testid="input-blogger-post-url"
              className="flex-1 bg-[#141414] border border-[#2A2A2A] rounded-md px-3 py-2 text-sm text-[#F5F5F5] placeholder:text-[#5a5a5a] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]"
            />
            {bloggerPostUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setBloggerPostUrl("");
                  persistPostUrl("");
                }}
                data-testid="clear-blogger-post-url"
                className="border-[#2A2A2A] text-[#a0a0a0] hover:bg-[#141414] hover:text-[#F5F5F5]"
              >
                Clear
              </Button>
            )}
          </div>
          <div className="mt-2 text-[10px] text-[#7a7a7a]" data-testid="blogger-url-swap-status">
            {bloggerPostUrl.trim() ? (
              <span className="text-[#8ac686]">
                ✓ Placeholder swapped · Copy Post Text will now include your live URL
                {savingUrl && " · saving…"}
              </span>
            ) : (
              <span>
                After publishing on Blogger, paste the live URL — every GBP copy from now on carries it.
              </span>
            )}
          </div>
        </div>

        <PlainBlock text={gbpRendered} testid="preview-gbp" />

        {/* Image preview grid for GBP */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-1.5">
              <ImageIcon size={12} weight="fill" />
              {images.length > 0
                ? `${images.length} site photo${images.length > 1 ? "s" : ""} attached`
                : "Upload site photos to attach here"}
            </div>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#7a7a7a]">
              {category || "—"} · {location || "—"}
            </span>
          </div>
          {images.length === 0 ? (
            <div
              className="rounded-md border border-dashed border-[#2A2A2A] bg-[#0f0f0f] p-6 text-center text-xs text-[#7a7a7a]"
              data-testid="gbp-images-empty"
            >
              No on-site photos yet. Drop them in the uploader on the left — they will appear here for one-tap GBP upload.
            </div>
          ) : (
            <div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
              data-testid="gbp-images-grid"
            >
              {images.map((img) => (
                <div
                  key={img.id}
                  className="relative group rounded-md overflow-hidden border border-[#2A2A2A] aspect-square bg-[#0f0f0f]"
                  data-testid={`gbp-image-${img.id}`}
                >
                  <img
                    src={img.url}
                    alt={img.filename}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => downloadImage(img.url, img.filename)}
                    data-testid={`gbp-image-download-${img.id}`}
                    className="absolute inset-0 flex items-center justify-center bg-[#0A0A0A]/70 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold">
                      <DownloadSimple size={12} weight="bold" />
                      Download
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </TabsContent>

      {/* 7. Meta Ad */}
      <TabsContent value="ad" className="mt-5">
        <SectionHead
          eyebrow="Performance Meta Ad · AIDA · Hinglish"
          sub="Headline · Attention · Interest · Desire · Action · CTA Button"
          copyText={assets.meta_ad}
          copyTestid="copy-meta-ad"
          copyLabel="Copy Ad Copy"
        />
        <PlainBlock text={assets.meta_ad} testid="preview-meta-ad" />
      </TabsContent>

      {/* 8. Reels Script */}
      <TabsContent value="reels" className="mt-5">
        <SectionHead
          eyebrow="High-Retention Reels Script"
          sub="Table · Timestamp · Visual · Kinetic Typography · Hinglish VO"
          copyText={assets.reels_script}
          copyTestid="copy-reels"
          copyLabel="Copy Script"
        />
        <HtmlBlock html={assets.reels_script} testid="preview-reels" maxH="600px" />
      </TabsContent>

      {/* 9. IG / LinkedIn */}
      <TabsContent value="social" className="mt-5">
        <SectionHead
          eyebrow="Instagram · LinkedIn Post"
          sub="Hinglish caption + technical bullets + 25 segmented hashtags"
          copyText={assets.social_caption}
          copyTestid="copy-social"
          copyLabel="Copy Caption & Hashtags"
          right={
            <>
              <Button
                size="sm"
                onClick={() =>
                  openLink(socialLinks.instagram_url, "https://www.instagram.com/", "Instagram")
                }
                data-testid="open-instagram-btn"
                className="bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white font-semibold h-9 px-3 hover:opacity-90"
              >
                <InstagramLogo size={14} weight="fill" />
                <span className="ml-1.5 text-xs">Open Instagram</span>
              </Button>
            </>
          }
        />
        <PlainBlock text={assets.social_caption} testid="preview-social" />
      </TabsContent>

      {/* 10. Facebook Community */}
      <TabsContent value="fb" className="mt-5">
        <SectionHead
          eyebrow="Facebook Community Post"
          sub="Discussion hook for new-flat handovers + search tags"
          copyText={assets.facebook_post}
          copyTestid="copy-fb-post"
          copyLabel="Copy FB Post"
          right={
            <Button
              size="sm"
              onClick={() =>
                openLink(socialLinks.facebook_url, "https://www.facebook.com/", "Facebook")
              }
              data-testid="open-facebook-btn"
              className="bg-[#1877F2] text-white font-semibold h-9 px-3 hover:bg-[#1464d1]"
            >
              <FacebookLogo size={14} weight="fill" />
              <span className="ml-1.5 text-xs">Open Facebook Page</span>
            </Button>
          }
        />
        <PlainBlock text={assets.facebook_post} testid="preview-fb-post" />
      </TabsContent>

      {/* 11. WhatsApp Drip */}
      <TabsContent value="whatsapp" className="mt-5">
        <SectionHead
          eyebrow="WhatsApp Drip Campaign"
          sub="Day 1 Awareness · Day 3 Closing Urgency · direct-call CTA"
          copyText={assets.whatsapp_drip}
          copyTestid="copy-whatsapp"
          copyLabel="Copy Drip"
        />
        <PlainBlock text={assets.whatsapp_drip} testid="preview-whatsapp" />
      </TabsContent>
    </Tabs>
  );
}
