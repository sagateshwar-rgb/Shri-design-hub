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

export default function GeneratedPreview({ assets, images = [], category, location }) {
  const [socialLinks, setSocialLinks] = useState({
    blogger_url: "",
    instagram_url: "",
    facebook_url: "",
  });

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then(({ data }) => {
        setSocialLinks({
          blogger_url: data.blogger_url || "",
          instagram_url: data.instagram_url || "",
          facebook_url: data.facebook_url || "",
        });
      })
      .catch(() => {});
  }, []);

  const openLink = (url, fallback, label) => {
    const target = (url || "").trim() || fallback;
    if (!url) {
      toast.info(`Tip: Save your ${label} URL in Settings for one-tap publishing`);
    }
    window.open(target, "_blank", "noopener,noreferrer");
  };

  return (
    <Tabs defaultValue="blog" className="w-full">
      <TabsList className="bg-[#0f0f0f] border border-[#2A2A2A] p-1 h-auto rounded-md">
        <TabsTrigger
          value="blog"
          data-testid="tab-blog"
          className="data-[state=active]:bg-[#D4AF37] data-[state=active]:text-[#0A0A0A] text-[#a0a0a0] text-xs gap-1.5 px-4 py-2"
        >
          <Code size={14} weight="bold" /> Blogger SEO Post
        </TabsTrigger>
        <TabsTrigger
          value="gbp"
          data-testid="tab-gbp"
          className="data-[state=active]:bg-[#D4AF37] data-[state=active]:text-[#0A0A0A] text-[#a0a0a0] text-xs gap-1.5 px-4 py-2"
        >
          <Storefront size={14} weight="bold" /> Google Maps Post
        </TabsTrigger>
        <TabsTrigger
          value="social"
          data-testid="tab-social"
          className="data-[state=active]:bg-[#D4AF37] data-[state=active]:text-[#0A0A0A] text-[#a0a0a0] text-xs gap-1.5 px-4 py-2"
        >
          <InstagramLogo size={14} weight="bold" /> Meta (FB/IG) Post
        </TabsTrigger>
      </TabsList>

      <TabsContent value="blog" className="mt-5">
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">SEO Blog Post</div>
            <div className="text-xs text-[#7a7a7a] mt-1">Rendered HTML preview · ready for Blogger</div>
          </div>
          <div className="flex items-center gap-2">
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
            <CopyButton text={assets.blog_html} testid="copy-blog" label="Copy HTML" />
          </div>
        </div>

        {assets.slug && (
          <div
            className="mb-4 rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-3 flex items-center gap-3"
            data-testid="blog-slug-box"
          >
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] shrink-0">
              Permalink&nbsp;/
            </div>
            <code className="flex-1 text-xs text-[#F5F5F5] truncate font-mono" data-testid="blog-slug-value">
              {assets.slug}
            </code>
            <CopyButton text={assets.slug} testid="copy-slug" />
          </div>
        )}

        <div
          className="blog-preview rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-6 max-h-[520px] overflow-y-auto fade-in"
          data-testid="preview-blog"
          dangerouslySetInnerHTML={{ __html: assets.blog_html }}
        />
      </TabsContent>

      <TabsContent value="gbp" className="mt-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">
              Google Maps · Business Profile Update
            </div>
            <div className="text-xs text-[#7a7a7a] mt-1">
              Local Pune SEO · nearby landmarks · direct-line CTA
            </div>
          </div>
          <CopyButton text={assets.gbp_update} testid="copy-gbp" label="Copy Post Text" />
        </div>

        <div
          className="rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-6 leading-relaxed text-[#C7C7C7] fade-in"
          data-testid="preview-gbp"
        >
          {assets.gbp_update}
        </div>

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

      <TabsContent value="social" className="mt-5">
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">Instagram · Facebook</div>
            <div className="text-xs text-[#7a7a7a] mt-1">Caption + 15 localized Pune hashtags</div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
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
            <CopyButton
              text={assets.social_caption}
              testid="copy-social"
              label="Copy Caption & Hashtags"
            />
          </div>
        </div>
        <div
          className="rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-6 whitespace-pre-wrap leading-relaxed text-[#C7C7C7] fade-in"
          data-testid="preview-social"
        >
          {assets.social_caption}
        </div>
      </TabsContent>
    </Tabs>
  );
}
