import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Key, ShieldCheck, Sparkle, Info, MapPin, ArrowCounterClockwise, Storefront, LinkSimple, InstagramLogo, FacebookLogo, Article, PuzzlePiece, DownloadSimple } from "@phosphor-icons/react";
import { API, BRAND, LOCATIONS } from "@/lib/constants";

export default function Settings() {
  const [key, setKey] = useState("");
  const [useEmergent, setUseEmergent] = useState(true);
  const [landmarks, setLandmarks] = useState({});
  const [defaults, setDefaults] = useState({});
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [bloggerUrl, setBloggerUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingLandmarks, setSavingLandmarks] = useState(false);
  const [savingLinks, setSavingLinks] = useState(false);
  const [savingSocial, setSavingSocial] = useState(false);

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then(({ data }) => {
        setKey(data.gemini_api_key || "");
        setUseEmergent(data.use_emergent_key !== false);
        setLandmarks(data.landmarks || {});
        setGoogleMapsUrl(data.google_maps_url || "");
        setGoogleReviewUrl(data.google_review_url || "");
        setBloggerUrl(data.blogger_url || "");
        setInstagramUrl(data.instagram_url || "");
        setFacebookUrl(data.facebook_url || "");
      })
      .catch(() => {});
    axios
      .get(`${API}/landmarks`)
      .then(({ data }) => setDefaults(data.defaults || {}))
      .catch(() => {});
  }, []);

  const buildPayload = () => ({
    gemini_api_key: key || null,
    use_emergent_key: useEmergent,
    landmarks,
    google_maps_url: googleMapsUrl.trim() || null,
    google_review_url: googleReviewUrl.trim() || null,
    blogger_url: bloggerUrl.trim() || null,
    instagram_url: instagramUrl.trim() || null,
    facebook_url: facebookUrl.trim() || null,
  });

  const save = async () => {
    setSaving(true);
    try {
      await axios.post(`${API}/settings`, buildPayload());
      toast.success("Settings saved");
    } catch {
      toast.error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  const saveLandmarks = async () => {
    setSavingLandmarks(true);
    try {
      await axios.post(`${API}/settings`, buildPayload());
      toast.success("Landmark cues saved");
    } catch {
      toast.error("Could not save landmarks");
    } finally {
      setSavingLandmarks(false);
    }
  };

  const saveLinks = async () => {
    setSavingLinks(true);
    try {
      await axios.post(`${API}/settings`, buildPayload());
      toast.success("Google links saved");
    } catch {
      toast.error("Could not save links");
    } finally {
      setSavingLinks(false);
    }
  };

  const saveSocial = async () => {
    setSavingSocial(true);
    try {
      await axios.post(`${API}/settings`, buildPayload());
      toast.success("Social links saved");
    } catch {
      toast.error("Could not save social links");
    } finally {
      setSavingSocial(false);
    }
  };

  const resetLocation = (loc) => {
    setLandmarks((prev) => ({ ...prev, [loc]: defaults[loc] || "" }));
    toast.info(`Reverted ${loc} to default cue`);
  };

  return (
    <div className="px-6 lg:px-12 py-8 lg:py-10 max-w-[1100px]">
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.28em] text-[#D4AF37] gold-underline pb-1 inline-block">
          Configuration
        </div>
        <h2 className="font-serif text-4xl lg:text-5xl mt-4 text-[#F5F5F5]">Settings</h2>
        <p className="text-sm text-[#7a7a7a] mt-2 max-w-lg">
          Manage the Gemini source, curate location intelligence, and review brand guardrails.
        </p>
      </div>

      <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-8 mb-6">
        <div className="flex items-start gap-3 mb-6">
          <Sparkle size={20} weight="fill" className="text-[#D4AF37] mt-0.5" />
          <div>
            <div className="text-sm font-medium text-[#F5F5F5]">Use Emergent Universal Key</div>
            <div className="text-xs text-[#7a7a7a] mt-1">
              Zero-setup Gemini access billed to your Emergent balance. Toggle off to use your own Gemini key.
            </div>
          </div>
          <div className="ml-auto">
            <Switch
              checked={useEmergent}
              onCheckedChange={setUseEmergent}
              data-testid="toggle-emergent-key"
              className="data-[state=checked]:bg-[#D4AF37]"
            />
          </div>
        </div>

        <div className="pt-6 border-t border-[#2A2A2A]">
          <Label className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0] flex items-center gap-2 mb-3">
            <Key size={14} className="text-[#D4AF37]" /> Gemini API Key (optional override)
          </Label>
          <Input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIza…"
            disabled={useEmergent}
            data-testid="input-gemini-key"
            className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 disabled:opacity-40"
          />
          <div className="mt-2 flex items-start gap-2 text-[11px] text-[#7a7a7a]">
            <Info size={12} className="mt-0.5" />
            <span>Stored server-side. Never rendered back in plain text — only masked.</span>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={save}
            disabled={saving}
            data-testid="save-settings-button"
            className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold px-6 h-11"
          >
            {saving ? "Saving…" : "Save Settings"}
          </Button>
        </div>
      </Card>

      {/* Google Business Profile links */}
      <Card
        className="bg-[#0f0f0f] border-[#D4AF37]/50 p-8 mb-6"
        data-testid="google-links-card"
      >
        <div className="flex items-center gap-2 mb-2">
          <Storefront size={18} weight="fill" className="text-[#D4AF37]" />
          <div className="text-sm font-medium text-[#F5F5F5]">
            Google Business Profile Links
          </div>
        </div>
        <p className="text-xs text-[#7a7a7a] mb-6 max-w-2xl">
          Paste the real Google Maps + review shortlinks below. Every "View on Google Maps" button and every WhatsApp review request across the app will use these. Leave blank to fall back to a Google Maps search for {BRAND.name}.
        </p>

        <div className="space-y-5">
          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-2 mb-2">
              <Storefront size={12} weight="fill" />
              Google Business Profile (Maps) URL
            </Label>
            <Input
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/place/..."
              data-testid="input-google-maps-url"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm"
            />
            <div className="mt-2 flex items-start gap-2 text-[11px] text-[#7a7a7a]">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>
                Open your listing on Google Maps → tap Share → Copy link.
              </span>
            </div>
          </div>

          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-2 mb-2">
              <LinkSimple size={12} weight="fill" />
              Direct Google Review Shortlink
            </Label>
            <Input
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/.../review"
              data-testid="input-google-review-url"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm"
            />
            <div className="mt-2 flex items-start gap-2 text-[11px] text-[#7a7a7a]">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>
                Grab the "Ask for reviews" shortlink from your Google Business dashboard so customers land straight on the star selector.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={saveLinks}
            disabled={savingLinks}
            data-testid="save-google-links-button"
            className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold px-6 h-11"
          >
            {savingLinks ? "Saving…" : "Save Google Links"}
          </Button>
        </div>
      </Card>

      {/* Social Media & Publishing Profiles */}
      <Card
        className="bg-[#0f0f0f] border-[#D4AF37]/50 p-8 mb-6"
        data-testid="social-links-card"
      >
        <div className="flex items-center gap-2 mb-2">
          <InstagramLogo size={18} weight="fill" className="text-[#D4AF37]" />
          <div className="text-sm font-medium text-[#F5F5F5]">
            Social Media & Publishing Profiles
          </div>
        </div>
        <p className="text-xs text-[#7a7a7a] mb-6 max-w-2xl">
          Paste your Blogger dashboard, Instagram and Facebook page URLs. The output tabs will get one-tap "Open to Publish" buttons pointed straight at these profiles — no more hunting for the right tab.
        </p>

        <div className="space-y-5">
          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-2 mb-2">
              <Article size={12} weight="fill" />
              Blogger Dashboard / New Post URL
            </Label>
            <Input
              value={bloggerUrl}
              onChange={(e) => setBloggerUrl(e.target.value)}
              placeholder="https://www.blogger.com/blog/posts/YOUR_BLOG_ID"
              data-testid="input-blogger-url"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm"
            />
            <div className="mt-2 flex items-start gap-2 text-[11px] text-[#7a7a7a]">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>
                Open Blogger → your blog → copy the URL. The "Open Blogger to Publish" button will land here.
              </span>
            </div>
          </div>

          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-2 mb-2">
              <InstagramLogo size={12} weight="fill" />
              Instagram Profile / Page URL
            </Label>
            <Input
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/your_handle"
              data-testid="input-instagram-url"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm"
            />
          </div>

          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] flex items-center gap-2 mb-2">
              <FacebookLogo size={12} weight="fill" />
              Facebook Business Page URL
            </Label>
            <Input
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/your_page"
              data-testid="input-facebook-url"
              className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1 text-sm"
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={saveSocial}
            disabled={savingSocial}
            data-testid="save-social-links-button"
            className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold px-6 h-11"
          >
            {savingSocial ? "Saving…" : "Save Social Links"}
          </Button>
        </div>
      </Card>

      {/* Blogger Autofill Chrome extension */}
      <Card
        className="bg-[#0f0f0f] border-[#D4AF37]/50 p-8 mb-6"
        data-testid="blogger-extension-card"
      >
        <div className="flex items-start justify-between gap-4 flex-wrap mb-2">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <PuzzlePiece size={18} weight="fill" className="text-[#D4AF37]" />
              <div className="text-sm font-medium text-[#F5F5F5]">
                Blogger Autofill · Chrome Companion
              </div>
            </div>
            <p className="text-xs text-[#7a7a7a] max-w-2xl">
              One-click Blogger paste. On the Blog Post tab click{" "}
              <span className="text-[#D4AF37] font-medium">Copy for Extension</span>, then open
              Blogger — the extension paints the Title and offers a copy-assist panel for Search
              Description, Labels, Slug, Schema and Image SEO.
            </p>
          </div>
          <Button
            asChild
            data-testid="download-extension-button"
            className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold h-11 px-5 whitespace-nowrap"
          >
            <a
              href={`${API}/blogger-extension.zip`}
              download="blogger-autofill-extension.zip"
            >
              <DownloadSimple size={16} weight="bold" className="mr-2" />
              Download Extension
            </a>
          </Button>
        </div>

        <div
          className="mt-6 grid gap-3 sm:grid-cols-3"
          data-testid="extension-install-steps"
        >
          {[
            {
              n: "01",
              t: "Unzip",
              d: "Unzip the downloaded blogger-autofill-extension.zip anywhere on your machine.",
            },
            {
              n: "02",
              t: "Load Unpacked",
              d: (
                <>
                  Open <code className="text-[#D4AF37] bg-[#0A0A0A] border border-[#2A2A2A] rounded px-1.5 py-0.5">chrome://extensions</code>{" "}
                  → toggle <b>Developer mode</b> → click <b>Load unpacked</b> → pick the unzipped folder.
                </>
              ),
            },
            {
              n: "03",
              t: "Autofill",
              d: (
                <>
                  Open Blogger post editor → click the gold <b>Sagateshwar Autofill</b> button at bottom-right.
                </>
              ),
            },
          ].map((step) => (
            <div
              key={step.n}
              className="rounded-md border border-[#2A2A2A] bg-[#141414] p-4"
              data-testid={`ext-step-${step.n}`}
            >
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] mb-2">
                {step.n} · {step.t}
              </div>
              <div className="text-xs text-[#C7C7C7] leading-relaxed">{step.d}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-[10px] text-[#7a7a7a]">
          Local-only · nothing is sent anywhere · runs only on <code>blogger.com</code>.
        </div>
      </Card>

      {/* Landmark editor */}
      <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-8 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <MapPin size={18} weight="fill" className="text-[#D4AF37]" />
          <div className="text-sm font-medium text-[#F5F5F5]">Location Intelligence</div>
        </div>
        <p className="text-xs text-[#7a7a7a] mb-6 max-w-2xl">
          These landmark cues are injected into every generation so blogs, GBP updates and captions
          speak like an insider for each Pune area. Edit any cell to teach the writer new local detail.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LOCATIONS.map((loc) => {
            const overridden = defaults[loc] && landmarks[loc] && landmarks[loc] !== defaults[loc];
            return (
              <div key={loc}>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs uppercase tracking-[0.22em] text-[#D4AF37]">
                    {loc}
                  </Label>
                  <div className="flex items-center gap-2">
                    {overridden && (
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF37]/70">
                        edited
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => resetLocation(loc)}
                      data-testid={`landmark-reset-${loc.replace(/\s+/g, "-").toLowerCase()}`}
                      className="text-[10px] uppercase tracking-[0.18em] text-[#7a7a7a] hover:text-[#D4AF37] flex items-center gap-1"
                    >
                      <ArrowCounterClockwise size={11} /> Reset
                    </button>
                  </div>
                </div>
                <Textarea
                  value={landmarks[loc] || ""}
                  onChange={(e) =>
                    setLandmarks((prev) => ({ ...prev, [loc]: e.target.value }))
                  }
                  rows={3}
                  data-testid={`landmark-input-${loc.replace(/\s+/g, "-").toLowerCase()}`}
                  placeholder={defaults[loc] || `Landmark cues for ${loc}…`}
                  className="bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] text-sm focus-visible:ring-[#D4AF37] focus-visible:ring-1 resize-none"
                />
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={saveLandmarks}
            disabled={savingLandmarks}
            data-testid="save-landmarks-button"
            className="bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold px-6 h-11"
          >
            {savingLandmarks ? "Saving…" : "Save Landmark Cues"}
          </Button>
        </div>
      </Card>

      <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-8">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck size={18} weight="fill" className="text-[#D4AF37]" />
          <div className="text-sm font-medium text-[#F5F5F5]">Brand Guardrails</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF37] mb-2">Always emphasize</div>
            <ul className="text-[#C7C7C7] space-y-1.5">
              <li>· In-house factory joinery · zero middlemen</li>
              <li>· 45-day guaranteed delivery</li>
              <li>· 100% Calibrated BWP Marine Plywood (IS:710)</li>
              <li>· Genuine Hettich / Hafele fittings</li>
              <li>· Direct line: {BRAND.phone}</li>
            </ul>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#e6a4a4] mb-2">Never used</div>
            <div className="flex flex-wrap gap-1.5">
              {["cheap", "sasta", "budget", "discount", "low cost", "affordable", "carpenter", "mistri", "warranty"].map((w) => (
                <span
                  key={w}
                  className="text-[11px] px-2 py-1 rounded bg-[#1a0f0f] border border-[#3a1f1f] text-[#e6a4a4] line-through"
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
