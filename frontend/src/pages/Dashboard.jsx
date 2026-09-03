import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  MagicWand,
  MapPin,
  StackSimple,
  Warning,
  ArrowsClockwise,
  CheckCircle,
  NotePencil,
  Storefront,
  InstagramLogo,
  Link as LinkIcon,
  WhatsappLogo,
  Rocket,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
  SelectSeparator,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

import ImageUploader from "@/components/ImageUploader";
import GeneratedPreview from "@/components/GeneratedPreview";
import CampaignHeatmap from "@/components/CampaignHeatmap";
import DigestCard from "@/components/DigestCard";
import { API, CATEGORY_GROUPS, LOCATIONS, CHANNELS, BRAND } from "@/lib/constants";

const CUSTOM_TOKEN = "__custom__";

const iconFor = (id) => ({ blogger: NotePencil, gbp: Storefront, meta: InstagramLogo }[id]);

export default function Dashboard() {
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [location, setLocation] = useState("");
  const [landmark, setLandmark] = useState("");
  const [challenge, setChallenge] = useState("");
  const [images, setImages] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [assets, setAssets] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [channels, setChannels] = useState({ blogger: true, gbp: true, meta: true });
  const [duplicate, setDuplicate] = useState(null);
  const [stats, setStats] = useState({ total_campaigns: 0, total_images: 0, by_channel: {} });
  const [previewLink, setPreviewLink] = useState(null);
  const [creatingPreview, setCreatingPreview] = useState(false);

  const refreshStats = async () => {
    try {
      const { data } = await axios.get(`${API}/stats`);
      setStats(data);
    } catch {
      /* stats are best-effort */
    }
  };

  useEffect(() => {
    refreshStats();
  }, []);

  const effectiveCategory = showCustom ? customCategory.trim() : category;
  const canGenerate =
    effectiveCategory.length >= 3 &&
    location &&
    landmark.trim().length >= 4 &&
    challenge.trim().length >= 8 &&
    !generating;

  useEffect(() => {
    if (effectiveCategory && location) {
      axios
        .get(`${API}/campaigns/duplicate-check`, {
          params: { category: effectiveCategory, location, days: 30 },
        })
        .then(({ data }) => setDuplicate(data))
        .catch(() => setDuplicate(null));
    } else {
      setDuplicate(null);
    }
  }, [effectiveCategory, location]);

  const selectedChannels = useMemo(
    () => Object.entries(channels).filter(([, v]) => v).map(([k]) => k),
    [channels]
  );

  const onGenerate = async () => {
    if (!canGenerate) return;
    setGenerating(true);
    setAssets(null);
    setPreviewLink(null);
    const payload = {
      category: effectiveCategory,
      location,
      landmark: landmark.trim(),
      challenge: challenge.trim(),
      image_urls: images.map((i) => i.url),
    };
    try {
      // Fire technical + creative batches in parallel to stay under the ingress upstream timeout.
      const [tech, creative] = await Promise.all([
        axios.post(`${API}/generate/technical`, payload),
        axios.post(`${API}/generate/creative`, payload),
      ]);
      setAssets({ ...tech.data, ...creative.data });
      toast.success("11-asset CMO pack ready");
    } catch (e) {
      const msg = e?.response?.data?.detail || "Generation failed";
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const createPreviewLink = async () => {
    if (!assets) return;
    setCreatingPreview(true);
    try {
      const { data } = await axios.post(`${API}/preview`, {
        category: effectiveCategory,
        location,
        assets,
      });
      const fullUrl = `${window.location.origin}${data.url}`;
      setPreviewLink({ ...data, fullUrl });
      toast.success("Preview link ready");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not create preview");
    } finally {
      setCreatingPreview(false);
    }
  };

  const copyPreviewLink = async () => {
    if (!previewLink) return;
    try {
      await navigator.clipboard.writeText(previewLink.fullUrl);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Copy failed");
    }
  };

  const sharePreviewOnWhatsApp = () => {
    if (!previewLink) return;
    const msg = encodeURIComponent(
      `Ashok Kumar — quick preview of the ${effectiveCategory} campaign for ${location}, Pune:\n${previewLink.fullUrl}`
    );
    window.open(`https://wa.me/91${BRAND.phoneDigits}?text=${msg}`, "_blank", "noopener");
  };

  const pickFromHeatmap = (c, l) => {
    setShowCustom(false);
    setCustomCategory("");
    setCategory(c);
    setLocation(l);
    setAssets(null);
    setPreviewLink(null);
    // Auto-suggest a landmark from Settings landmark map if empty
    if (!landmark.trim()) {
      axios
        .get(`${API}/landmarks`)
        .then(({ data }) => {
          const cue = data?.effective?.[l];
          if (cue) setLandmark(cue);
        })
        .catch(() => {});
    }
    toast.info(`Locked in ${c} · ${l}`);
  };

  const onPublish = async (channelId) => {
    if (!assets) return;
    setPublishing(true);
    try {
      await axios.post(`${API}/publish`, {
        category,
        location,
        channels: [channelId],
        assets,
        image_ids: images.map((i) => i.id),
      });
      toast.success(`Published to ${CHANNELS.find((c) => c.id === channelId).label.replace(/^(Publish to |Update |Post to )/, "")}`);
      refreshStats();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Publish failed");
    } finally {
      setPublishing(false);
    }
  };

  const onPublishAll = async () => {
    if (!assets || selectedChannels.length === 0) {
      toast.error("Select at least one channel");
      return;
    }
    setPublishing(true);
    try {
      await axios.post(`${API}/publish`, {
        category,
        location,
        channels: selectedChannels,
        assets,
        image_ids: images.map((i) => i.id),
      });
      toast.success(`Campaign pushed across ${selectedChannels.length} channel(s)`);
      refreshStats();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Publish failed");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="px-6 lg:px-12 py-8 lg:py-10 max-w-[1400px]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-[#D4AF37] gold-underline pb-1 inline-block">
            Command Deck
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl mt-4 text-[#F5F5F5]">
            Compose today&rsquo;s campaign.
          </h2>
          <p className="text-sm text-[#7a7a7a] mt-2 max-w-lg">
            Upload the on-site execution, pick the piece + Pune locality + landmark + challenge — Gemini drafts your full 11-asset CMO pack: strategy, DSLR prompts, landing page, blog, GBP, ads, reels, socials and WhatsApp drip.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Campaigns" value={stats.total_campaigns} testid="stat-campaigns" />
          <StatTile label="Photos" value={stats.total_images} testid="stat-photos" />
          <StatTile
            label="Meta Posts"
            value={stats.by_channel?.meta || 0}
            testid="stat-meta"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <CampaignHeatmap onPick={pickFromHeatmap} />
        </div>
        <div className="lg:col-span-1">
          <DigestCard />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column — inputs */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-6">
            <div className="flex items-center gap-2 mb-4">
              <StackSimple size={16} className="text-[#D4AF37]" />
              <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">Category</div>
            </div>
            <Select
              value={showCustom ? CUSTOM_TOKEN : category}
              onValueChange={(v) => {
                if (v === CUSTOM_TOKEN) {
                  setShowCustom(true);
                  setCategory("");
                } else {
                  setShowCustom(false);
                  setCategory(v);
                }
              }}
            >
              <SelectTrigger
                data-testid="select-category"
                className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] focus:ring-[#D4AF37] focus:ring-1 h-11"
              >
                <SelectValue placeholder="Select a signature piece" />
              </SelectTrigger>
              <SelectContent className="bg-[#121212] border-[#2A2A2A] text-[#F5F5F5] max-h-[420px]">
                {CATEGORY_GROUPS.map((g, gi) => (
                  <SelectGroup key={g.group}>
                    <SelectLabel className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] px-2 pt-3 pb-1">
                      {g.group}
                    </SelectLabel>
                    {g.items.map((item) => {
                      const val = `${g.group} · ${item}`;
                      return (
                        <SelectItem
                          key={val}
                          value={val}
                          className="focus:bg-[#1c1c1c] focus:text-[#D4AF37] pl-3"
                          data-testid={`category-option-${val
                            .replace(/[^a-zA-Z0-9]+/g, "-")
                            .toLowerCase()}`}
                        >
                          {item}
                        </SelectItem>
                      );
                    })}
                    {gi < CATEGORY_GROUPS.length - 1 && (
                      <SelectSeparator className="bg-[#2A2A2A] my-1" />
                    )}
                  </SelectGroup>
                ))}
                <SelectSeparator className="bg-[#2A2A2A] my-1" />
                <SelectItem
                  value={CUSTOM_TOKEN}
                  className="focus:bg-[#1c1c1c] focus:text-[#D4AF37] font-medium text-[#D4AF37]"
                  data-testid="category-option-custom"
                >
                  + Add Custom Category
                </SelectItem>
              </SelectContent>
            </Select>

            {showCustom && (
              <Input
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Type your custom category — e.g., Home Bar Cabinet"
                data-testid="custom-category-input"
                className="mt-3 bg-[#141414] border-[#D4AF37]/60 text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1"
              />
            )}

            <div className="flex items-center gap-2 mb-4 mt-6">
              <MapPin size={16} className="text-[#D4AF37]" />
              <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">Pune Location</div>
            </div>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger
                data-testid="select-location"
                className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] focus:ring-[#D4AF37] focus:ring-1 h-11"
              >
                <SelectValue placeholder="Select area" />
              </SelectTrigger>
              <SelectContent className="bg-[#121212] border-[#2A2A2A] text-[#F5F5F5]">
                {LOCATIONS.map((l) => (
                  <SelectItem
                    key={l}
                    value={l}
                    className="focus:bg-[#1c1c1c] focus:text-[#D4AF37]"
                    data-testid={`location-option-${l.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {duplicate?.duplicate && (
              <div
                className="mt-5 flex items-start gap-2 rounded-md border border-[#4a3a10] bg-[#1a1508] px-3 py-2.5 text-xs text-[#e8c76a]"
                data-testid="duplicate-warning"
              >
                <Warning size={14} weight="fill" className="mt-0.5" />
                <span>
                  {duplicate.recent_count} campaign(s) already ran for this combo in the last 30 days.
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 mb-4 mt-6">
              <MapPin size={16} className="text-[#D4AF37]" />
              <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">Local Landmark</div>
            </div>
            <Input
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g., near Wakad Chowk, opposite Cummins Circle"
              data-testid="input-landmark"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1"
            />
            <div className="mt-1.5 text-[10px] text-[#7a7a7a]">
              A specific street, chowk or society Gemini can name-drop in the copy.
            </div>

            <div className="flex items-center gap-2 mb-4 mt-6">
              <Warning size={16} className="text-[#D4AF37]" />
              <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">Architectural Challenge</div>
            </div>
            <Textarea
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
              placeholder="e.g., L-shaped 12ft kitchen with a load-bearing pillar mid-run; homeowner needs seamless corner storage without site cutting."
              rows={4}
              data-testid="input-challenge"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm resize-none"
            />
            <div className="mt-1.5 text-[10px] text-[#7a7a7a]">
              The trigger / problem the piece solves. Fuels the AIDA angle in every asset.
            </div>
          </Card>

          <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-6">
            <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0] mb-4">
              On-site Photos
            </div>
            <ImageUploader images={images} setImages={setImages} />
          </Card>

          <Button
            onClick={onGenerate}
            disabled={!canGenerate}
            data-testid="generate-ai-button"
            className="h-14 bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] rounded-md font-semibold text-sm tracking-wide disabled:bg-[#1a1a1a] disabled:text-[#555]"
          >
            {generating ? (
              <>
                <ArrowsClockwise size={18} className="animate-spin mr-2" />
                Drafting your assets…
              </>
            ) : (
              <>
                <MagicWand size={18} weight="fill" className="mr-2" />
                Generate 11-Asset CMO Pack
              </>
            )}
          </Button>
        </div>

        {/* Right column — preview + publish */}
        <div className="lg:col-span-2">
          <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-6 min-h-[520px]">
            {generating && <SkeletonPreview />}
            {!generating && !assets && <EmptyPreview />}
            {!generating && assets && (
              <>
                <GeneratedPreview assets={assets} images={images} category={effectiveCategory} location={location} />

                {assets.blogger_permalink && (
                  <div
                    className="mt-6 rounded-md border border-[#2A2A2A] bg-[#0f0f0f] p-4 flex items-center gap-4"
                    data-testid="blogger-permalink-preview"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] mb-1">
                        Blogger Permalink · pushed on publish
                      </div>
                      <code className="block text-xs text-[#F5F5F5] font-mono truncate">
                        {assets.blogger_permalink}
                      </code>
                    </div>
                    {assets.featured_image_url && (
                      <div className="hidden sm:block shrink-0">
                        <img
                          src={assets.featured_image_url}
                          alt="hero"
                          className="w-16 h-16 rounded-md object-cover border border-[#2A2A2A]"
                          data-testid="permalink-hero-thumb"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Owner-facing preview link */}
                <div
                  className="mt-4 rounded-md border border-[#D4AF37]/50 bg-[#141005] p-4"
                  data-testid="owner-preview-section"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                        Owner preview link
                      </div>
                      <div className="text-xs text-[#c7c7c7] mt-1 max-w-md">
                        Share on WhatsApp before hitting publish — the link opens a clean, brand-styled read for Ashok Kumar with call &amp; site CTAs.
                      </div>
                    </div>
                    {!previewLink ? (
                      <Button
                        onClick={createPreviewLink}
                        disabled={creatingPreview}
                        data-testid="create-preview-link"
                        className="h-10 bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold"
                      >
                        <LinkIcon size={14} weight="bold" className="mr-1.5" />
                        {creatingPreview ? "Creating…" : "Generate shareable link"}
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={copyPreviewLink}
                          data-testid="copy-preview-link"
                          className="h-10 border-[#D4AF37] text-[#D4AF37] hover:bg-[#1c1608]"
                        >
                          <LinkIcon size={14} weight="bold" className="mr-1.5" /> Copy
                        </Button>
                        <Button
                          onClick={sharePreviewOnWhatsApp}
                          data-testid="share-preview-whatsapp"
                          className="h-10 bg-[#25D366] text-[#0A0A0A] hover:bg-[#2FE175] font-semibold"
                        >
                          <WhatsappLogo size={14} weight="fill" className="mr-1.5" /> Share
                        </Button>
                      </div>
                    )}
                  </div>
                  {previewLink && (
                    <code
                      className="block mt-3 text-[11px] text-[#F5F5F5] font-mono truncate"
                      data-testid="preview-link-url"
                    >
                      {previewLink.fullUrl}
                    </code>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-[#2A2A2A]">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">
                        Publish Channels · Bulk Push
                      </div>
                      <div className="text-xs text-[#7a7a7a] mt-1">
                        One tap fires Blogger, GBP and Meta together — or toggle any off for a targeted push.
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                    {CHANNELS.map((ch) => {
                      const Icon = iconFor(ch.id);
                      const on = channels[ch.id];
                      return (
                        <label
                          key={ch.id}
                          className={`flex items-center gap-3 p-4 rounded-md border cursor-pointer transition-colors ${
                            on
                              ? "border-[#D4AF37] bg-[#141005]"
                              : "border-[#2A2A2A] bg-[#0f0f0f] hover:border-[#3a3a3a]"
                          }`}
                          data-testid={`channel-toggle-${ch.id}`}
                        >
                          <Checkbox
                            checked={on}
                            onCheckedChange={(v) =>
                              setChannels((prev) => ({ ...prev, [ch.id]: !!v }))
                            }
                            className="border-[#3a3a3a] data-[state=checked]:bg-[#D4AF37] data-[state=checked]:border-[#D4AF37]"
                          />
                          <Icon size={18} className={on ? "text-[#D4AF37]" : "text-[#a0a0a0]"} />
                          <span className="text-sm text-[#F5F5F5]">{ch.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      onClick={onPublishAll}
                      disabled={publishing || selectedChannels.length === 0}
                      data-testid="publish-all-button"
                      className="flex-1 h-14 bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold text-base disabled:bg-[#1a1a1a] disabled:text-[#555]"
                    >
                      {publishing ? (
                        <>
                          <ArrowsClockwise size={18} className="animate-spin mr-2" /> Publishing…
                        </>
                      ) : (
                        <>
                          <Rocket size={18} weight="fill" className="mr-2" />
                          Bulk Push · {selectedChannels.length} channel{selectedChannels.length === 1 ? "" : "s"}
                        </>
                      )}
                    </Button>
                    {CHANNELS.map((ch) => {
                      const Icon = iconFor(ch.id);
                      return (
                        <Button
                          key={ch.id}
                          variant="outline"
                          onClick={() => onPublish(ch.id)}
                          disabled={publishing}
                          data-testid={`publish-single-${ch.id}`}
                          className="h-12 border-[#2A2A2A] text-[#F5F5F5] hover:border-[#D4AF37] hover:text-[#D4AF37] hover:bg-transparent"
                        >
                          <Icon size={16} className="mr-1.5" />
                          {ch.id === "blogger" ? "Blogger" : ch.id === "gbp" ? "GBP" : "Meta"}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </Card>
          <p className="text-[11px] text-[#7a7a7a] mt-3 tracking-wide">
            Brand guardrails active · {BRAND.name} · call {BRAND.phone}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value, testid }) {
  return (
    <div
      className="bg-[#0f0f0f] border border-[#2A2A2A] rounded-md px-4 py-3 min-w-[92px]"
      data-testid={testid}
    >
      <div className="text-[10px] uppercase tracking-[0.2em] text-[#7a7a7a]">{label}</div>
      <div className="font-serif text-2xl text-[#D4AF37] mt-1">{value}</div>
    </div>
  );
}

function EmptyPreview() {
  return (
    <div className="h-[480px] flex flex-col items-center justify-center text-center">
      <div className="w-14 h-14 rounded-full border border-[#2A2A2A] flex items-center justify-center text-[#D4AF37] mb-4">
        <MagicWand size={22} weight="fill" />
      </div>
      <div className="font-serif text-2xl text-[#F5F5F5]">Awaiting your brief.</div>
      <div className="text-sm text-[#7a7a7a] mt-2 max-w-sm">
        Pick a category, Pune location, drop a landmark and the architectural challenge — then let the CMO engine draft all 11 assets: strategy, cinematic render, DSLR prompts, landing page, blog, GBP, Meta ad, reels, IG/LinkedIn, Facebook and WhatsApp drip.
      </div>
    </div>
  );
}

function SkeletonPreview() {
  return (
    <div className="space-y-4">
      <div className="h-8 shimmer rounded" />
      <div className="h-4 shimmer rounded w-3/4" />
      <div className="h-4 shimmer rounded w-2/3" />
      <div className="h-40 shimmer rounded" />
      <div className="h-4 shimmer rounded w-1/2" />
      <div className="h-4 shimmer rounded w-3/5" />
    </div>
  );
}
