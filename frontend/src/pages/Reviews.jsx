import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  Sparkle,
  WhatsappLogo,
  ArrowsClockwise,
  Copy,
  Check,
  MapPin,
} from "@phosphor-icons/react";
import { API, BRAND, LOCATIONS } from "@/lib/constants";

const MAPS_SEARCH_FALLBACK =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Shri Sagateshwar India Interior Pune");

const SAMPLE_REVIEWS = [
  {
    name: "Rahul Deshpande",
    area: "Wakad",
    rating: 5,
    text:
      "Ashok Kumar's team executed our 3BHK in Wakad from drawing to handover in exactly 44 days. The BWP Marine Ply carcass and Hettich hinges feel like a five-star hotel, and every joinery line is razor sharp. Owner-led QC is real — nothing outsourced.",
  },
  {
    name: "Sneha Kulkarni",
    area: "Hinjewadi",
    rating: 5,
    text:
      "Chose Sagateshwar for our Hinjewadi Phase 2 apartment after 3 quotes. Their factory-cut modular kitchen with the anti-scratch acrylic and Blum drawers is a class above anything on Mumbai-Bangalore highway. Highly recommend.",
  },
  {
    name: "Amit Joshi",
    area: "Moshi",
    rating: 5,
    text:
      "Fluted glass wardrobe + cove-lit false ceiling for our Moshi Spine Road flat came out stunning. Ashok Kumar personally handled the final walkthrough — that level of ownership is rare in Pune interiors.",
  },
  {
    name: "Priya Iyer",
    area: "Ravet",
    rating: 5,
    text:
      "Full turnkey for our Ravet duplex — kitchen, wardrobes, TV unit, mandir, kids' room. Delivery in 45 days, in writing, actually happened. No excuses, no delays. Genuine Hafele fittings throughout.",
  },
  {
    name: "Vivek Patil",
    area: "Pimple Saudagar",
    rating: 4,
    text:
      "Detailing on the acoustic slatted TV console in our Pimple Saudagar apartment is beautiful. Minor delay of two days on curtains but Ashok Kumar's team compensated with an extra cove strip. Great team.",
  },
];

function Stars({ rating = 5 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={14}
          weight="fill"
          className={n <= Math.round(rating) ? "text-[#D4AF37]" : "text-[#3a3a3a]"}
        />
      ))}
    </div>
  );
}

export default function Reviews() {
  const [reviewText, setReviewText] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerArea, setReviewerArea] = useState("");
  const [rating, setRating] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
  const [copied, setCopied] = useState(false);
  const [gmapsUrl, setGmapsUrl] = useState("");
  const [greviewUrl, setGreviewUrl] = useState("");

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then(({ data }) => {
        setGmapsUrl((data.google_maps_url || "").trim());
        setGreviewUrl((data.google_review_url || "").trim());
      })
      .catch(() => {});
  }, []);

  // Effective URLs — with graceful fallbacks
  const mapsHref = gmapsUrl || MAPS_SEARCH_FALLBACK;
  const reviewLinkForMessage = greviewUrl || gmapsUrl || MAPS_SEARCH_FALLBACK;
  const isFallback = !gmapsUrl && !greviewUrl;

  const generate = async () => {
    if (!reviewText.trim() || reviewText.trim().length < 5) {
      toast.error("Paste the review first");
      return;
    }
    setLoading(true);
    setResponse("");
    try {
      const { data } = await axios.post(`${API}/reviews/respond`, {
        review_text: reviewText,
        reviewer_name: reviewerName.trim() || null,
        area: reviewerArea || null,
        rating: rating ? Number(rating) : null,
      });
      setResponse(data.response);
      toast.success("Response drafted");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not draft response");
    } finally {
      setLoading(false);
    }
  };

  const copyResponse = async () => {
    try {
      await navigator.clipboard.writeText(response);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copy failed");
    }
  };

  const requestWhatsAppReview = () => {
    const msg = encodeURIComponent(
      `Hi from Ashok Kumar at Shri Sagateshwar India 🙏\n\nIt was a pleasure delivering your interior — thank you for trusting our in-house factory joinery, 100% BWP Marine Ply and 45-day handover.\n\nIf you have 30 seconds, a quick Google review will help more Pune families discover our work:\n${reviewLinkForMessage}\n\nWith gratitude,\nAshok Kumar · +91 7038437427 · sagateshwar.in`
    );
    window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener");
  };

  return (
    <div className="px-6 lg:px-12 py-8 lg:py-10 max-w-[1400px]">
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.28em] text-[#D4AF37] gold-underline pb-1 inline-block">
          Reputation
        </div>
        <h2 className="font-serif text-4xl lg:text-5xl mt-4 text-[#F5F5F5]">
          Customer Reviews &amp; Reputation
        </h2>
        <p className="text-sm text-[#7a7a7a] mt-2 max-w-2xl">
          Draft polite, SEO-friendly replies to Google reviews in one tap, and turn every finished project into a fresh 5-star.
        </p>
      </div>

      {/* Rating badge */}
      <Card
        className="bg-[#0f0f0f] border-[#2A2A2A] p-6 mb-6 flex flex-col md:flex-row md:items-center gap-6"
        data-testid="rating-badge"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#141005] border border-[#D4AF37] flex flex-col items-center justify-center">
            <div className="font-serif text-2xl text-[#D4AF37] leading-none">
              {BRAND.ratingAverage}
            </div>
            <Star size={11} weight="fill" className="text-[#D4AF37] mt-0.5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a]">
              Google Business Profile
            </div>
            <div className="font-serif text-xl text-[#F5F5F5] mt-0.5">
              {BRAND.name}
            </div>
            <Stars rating={BRAND.ratingAverage} />
            <div className="text-xs text-[#a0a0a0] mt-1">
              {BRAND.ratingCount} verified reviews across Pune
            </div>
          </div>
        </div>

        <div className="md:ml-auto flex flex-col sm:flex-row gap-3">
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-google-reviews"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md border border-[#D4AF37] text-[#D4AF37] text-sm font-semibold hover:bg-[#141005]"
          >
            View on Google Maps
          </a>
          <Button
            onClick={requestWhatsAppReview}
            data-testid="request-whatsapp-review"
            className="h-11 bg-[#25D366] text-[#0A0A0A] hover:bg-[#2FE175] font-semibold"
          >
            <WhatsappLogo size={16} weight="fill" className="mr-2" />
            Request WhatsApp Review
          </Button>
        </div>
      </Card>

      {isFallback && (
        <div
          className="mb-6 rounded-md border border-[#4a3a10] bg-[#1a1508] px-4 py-3 flex items-start gap-2 text-xs text-[#e8c76a]"
          data-testid="google-links-fallback-notice"
        >
          <MapPin size={14} weight="fill" className="mt-0.5 shrink-0" />
          <span>
            Real Google Maps &amp; review shortlinks aren&rsquo;t saved yet. Buttons currently open a Google Maps search for{" "}
            <em>Shri Sagateshwar India Interior Pune</em>. Add the exact links in{" "}
            <a href="/settings" className="underline text-[#F0C84B]">
              Settings → Google Business Profile Links
            </a>
            .
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Review Responder */}
        <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-6" data-testid="ai-responder">
          <div className="flex items-center gap-2 mb-4">
            <Sparkle size={16} weight="fill" className="text-[#D4AF37]" />
            <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">
              AI Review Responder
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                Paste the Google review
              </Label>
              <Textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Beautiful work by Ashok Kumar's team. The wardrobes came out great and the finish is..."
                rows={5}
                data-testid="review-input"
                className="mt-2 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] focus-visible:ring-[#D4AF37] focus-visible:ring-1 resize-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                  Name (optional)
                </Label>
                <Input
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Rahul"
                  data-testid="reviewer-name-input"
                  className="mt-2 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-10 text-sm focus-visible:ring-[#D4AF37] focus-visible:ring-1"
                />
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                  Area
                </Label>
                <select
                  value={reviewerArea}
                  onChange={(e) => setReviewerArea(e.target.value)}
                  data-testid="reviewer-area-select"
                  className="mt-2 w-full bg-[#141414] border border-[#2A2A2A] rounded-md text-[#F5F5F5] h-10 text-sm px-3 focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                >
                  <option value="">—</option>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
                  Stars
                </Label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  data-testid="reviewer-rating-select"
                  className="mt-2 w-full bg-[#141414] border border-[#2A2A2A] rounded-md text-[#F5F5F5] h-10 text-sm px-3 focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                >
                  <option value="">—</option>
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r}★
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              onClick={generate}
              disabled={loading}
              data-testid="generate-response-button"
              className="w-full h-11 bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B] font-semibold"
            >
              {loading ? (
                <>
                  <ArrowsClockwise size={14} className="animate-spin mr-2" /> Drafting…
                </>
              ) : (
                <>
                  <Sparkle size={14} weight="fill" className="mr-2" />
                  Draft polite thank-you reply
                </>
              )}
            </Button>

            {response && (
              <div
                className="rounded-md border border-[#D4AF37]/40 bg-[#141005] p-4"
                data-testid="response-output"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                    Response
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyResponse}
                    data-testid="copy-response-button"
                    className="border-[#D4AF37] text-[#D4AF37] hover:bg-[#1c1608] hover:text-[#F0C84B]"
                  >
                    {copied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
                    <span className="ml-1 text-xs">{copied ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
                <p className="text-sm text-[#F5F5F5] leading-relaxed whitespace-pre-wrap">
                  {response}
                </p>
              </div>
            )}
          </div>
        </Card>

        {/* Sample verified reviews */}
        <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-6" data-testid="sample-reviews">
          <div className="flex items-center gap-2 mb-4">
            <Star size={16} weight="fill" className="text-[#D4AF37]" />
            <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">
              Verified Pune Reviews
            </div>
          </div>
          <div className="flex flex-col gap-4 max-h-[520px] overflow-y-auto pr-1">
            {SAMPLE_REVIEWS.map((r, i) => (
              <div
                key={i}
                className="border border-[#2A2A2A] rounded-md p-4 bg-[#0A0A0A]"
                data-testid={`review-${i}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#141005] border border-[#D4AF37] flex items-center justify-center text-[#D4AF37] text-xs font-semibold">
                      {r.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                    </div>
                    <div>
                      <div className="text-sm text-[#F5F5F5] font-medium">
                        {r.name}
                      </div>
                      <Badge className="bg-[#141414] text-[#D4AF37] border border-[#2A2A2A] hover:bg-[#141414] text-[10px] px-1.5 py-0 gap-1">
                        <MapPin size={9} />
                        {r.area}
                      </Badge>
                    </div>
                  </div>
                  <Stars rating={r.rating} />
                </div>
                <p className="text-xs text-[#C7C7C7] leading-relaxed mt-2">
                  {r.text}
                </p>
                <button
                  onClick={() => {
                    setReviewText(r.text);
                    setReviewerName(r.name.split(" ")[0]);
                    setReviewerArea(r.area);
                    setRating(String(r.rating));
                    toast.info("Loaded into responder");
                  }}
                  data-testid={`load-review-${i}`}
                  className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] hover:text-[#F0C84B] mt-3"
                >
                  Draft a reply →
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
