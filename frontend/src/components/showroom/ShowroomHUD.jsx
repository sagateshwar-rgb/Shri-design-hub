import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Phone,
  WhatsappLogo,
  X,
  Cube,
  CookingPot,
  Armchair,
  Bed,
  Hand,
  MapPin,
  ShieldCheck,
  Certificate,
  Clock,
  Sparkle,
  ArrowsInLineHorizontal,
} from "@phosphor-icons/react";
import { BRAND } from "@/lib/constants";

const WHATSAPP_LOCATIONS = ["Wakad", "Ravet", "Hinjewadi", "Moshi", "Pimple Saudagar"];

const HOTSPOTS = {
  "marine-ply": {
    title: "100% Calibrated BWP Marine Plywood",
    icon: ShieldCheck,
    kicker: "The substrate",
    body:
      "Every carcase, shutter and drawer is built on IS:710-grade BWP Marine Ply — calibrated to ±0.2mm so every joinery line stays sharp for a decade. No blockboard. No MDF. No compromise.",
    proof: "Zero swelling in 72-hour boil tests",
  },
  "edge-banding": {
    title: "German Factory Edge-Banding",
    icon: Certificate,
    kicker: "The finish",
    body:
      "Edges are sealed on our in-house German-imported edge-banding line at 180°C — invisible seam, glass-smooth run of the finger. Site-built work simply cannot replicate this.",
    proof: "0.4mm hairline seam · PU adhesive · lifetime bond",
  },
  handover: {
    title: "45-Day Handover Guarantee",
    icon: Clock,
    kicker: "The promise",
    body:
      "From the day drawings are frozen, Ashok Kumar signs a 45-day handover on paper. Milestone updates every week, owner-led final QC walkthrough, keys in hand — or delay penalty on us.",
    proof: "Written commitment · owner-led QC · milestone tracker",
  },
  "fluted-glass": {
    title: "Fluted Glass on Marine-Ply Carcase",
    icon: Sparkle,
    kicker: "The signature",
    body:
      "Every shutter is a real 5mm cast fluted-glass panel bonded to a BWP Marine-Ply frame — soft golden light diffuses through vertical ribs while the interior stays private. Aluminium seaming, mitre joints, zero silicone gunk.",
    proof: "5mm cast glass · aluminium seaming · concealed hinges",
  },
  "hettich-slides": {
    title: "Soft-Close Hettich Runners",
    icon: ArrowsInLineHorizontal,
    kicker: "The mechanics",
    body:
      "Every drawer and inner unit rides on genuine Hettich Quadro / Hafele Nova telescopic slides — 30 kg dynamic load, whisper-close every time, 10-year lifecycle. No site-market clones.",
    proof: "30 kg load · 80,000-cycle rated · imported hardware",
  },
};

export default function ShowroomHUD({ room, setRoom, hotspot, setHotspot }) {
  const [waOpen, setWaOpen] = useState(false);
  const info = hotspot ? HOTSPOTS[hotspot] : null;
  const Icon = info?.icon;

  const openWhatsApp = (loc) => {
    const msg = encodeURIComponent(
      `Hi Ashok, I'd like a site visit for my ${loc} home — please share available slots this week.`
    );
    window.open(`https://wa.me/91${BRAND.phoneDigits}?text=${msg}`, "_blank", "noopener");
    setWaOpen(false);
  };

  return (
    <>
      {/* Helper tag top-center */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none hidden md:block">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#0A0A0A]/80 backdrop-blur border border-[#2A2A2A] text-[11px] text-[#a0a0a0] tracking-[0.14em] uppercase">
          <Hand size={13} className="text-[#D4AF37]" />
          Drag to look around · Tap the dots for craft detail
        </div>
      </div>

      {/* Room selector (left) */}
      <div
        className="absolute top-16 md:top-20 left-4 md:left-8 z-30 flex flex-col gap-2"
        data-testid="room-selector"
      >
        <RoomPill
          active={room === "living"}
          onClick={() => setRoom("living")}
          icon={Armchair}
          label="Living Room"
          testid="room-btn-living"
        />
        <RoomPill
          active={room === "kitchen"}
          onClick={() => setRoom("kitchen")}
          icon={CookingPot}
          label="Kitchen"
          testid="room-btn-kitchen"
        />
        <RoomPill
          active={room === "bedroom"}
          onClick={() => setRoom("bedroom")}
          icon={Bed}
          label="Bedroom"
          testid="room-btn-bedroom"
        />
      </div>

      {/* Brand card (right, hidden on small screens) */}
      <div className="absolute top-16 md:top-20 right-4 md:right-8 z-30 hidden lg:flex flex-col items-end max-w-xs pointer-events-none">
        <div className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Virtual Showroom
        </div>
        <div className="font-serif text-2xl mt-1 text-[#F5F5F5] text-right leading-tight">
          Step inside a Sagateshwar home.
        </div>
        <div className="text-xs text-[#a0a0a0] mt-2 text-right">
          Built by Ashok Kumar's in-house factory — zero middlemen, 45-day delivery, real Hettich &amp; Hafele fittings.
        </div>
      </div>

      {/* Bottom-left: Book Site Visit */}
      <a
        href={`tel:+91${BRAND.phoneDigits}`}
        data-testid="cta-book-site-visit"
        className="absolute bottom-6 left-4 md:left-8 z-40 group inline-flex items-center gap-3 pl-2 pr-5 py-2 rounded-full bg-[#D4AF37] text-[#0A0A0A] shadow-[0_20px_50px_-15px_rgba(212,175,55,0.55)] hover:bg-[#F0C84B] transition-colors"
      >
        <span className="w-10 h-10 rounded-full bg-[#0A0A0A] text-[#D4AF37] flex items-center justify-center">
          <Phone size={18} weight="fill" />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[10px] uppercase tracking-[0.18em] opacity-80">Direct line</span>
          <span className="text-sm font-semibold">Book Site Visit with Ashok Kumar</span>
        </span>
      </a>

      {/* Bottom-right: WhatsApp launcher */}
      <div className="absolute bottom-6 right-4 md:right-8 z-40 flex flex-col items-end gap-3">
        {waOpen && (
          <div
            className="bg-[#0A0A0A] border border-[#2A2A2A] rounded-2xl p-3 w-64 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)] fade-in"
            data-testid="whatsapp-panel"
          >
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                Quick inquiry · pick your area
              </div>
              <button
                onClick={() => setWaOpen(false)}
                className="text-[#7a7a7a] hover:text-[#F5F5F5]"
                aria-label="close"
              >
                <X size={14} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {WHATSAPP_LOCATIONS.map((loc) => (
                <button
                  key={loc}
                  onClick={() => openWhatsApp(loc)}
                  data-testid={`wa-loc-${loc.replace(/\s+/g, "-").toLowerCase()}`}
                  className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-[#F5F5F5] hover:bg-[#141005] hover:text-[#D4AF37] text-left"
                >
                  <MapPin size={14} className="text-[#D4AF37]" />
                  {loc}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          onClick={() => setWaOpen((v) => !v)}
          data-testid="cta-whatsapp"
          className="inline-flex items-center gap-2 pl-2 pr-5 py-2 rounded-full bg-[#25D366] text-[#0A0A0A] font-semibold shadow-[0_20px_50px_-15px_rgba(37,211,102,0.5)] hover:bg-[#2FE175] transition-colors"
        >
          <span className="w-10 h-10 rounded-full bg-[#0A0A0A] text-[#25D366] flex items-center justify-center">
            <WhatsappLogo size={20} weight="fill" />
          </span>
          <span className="text-sm">WhatsApp Ashok Kumar</span>
        </button>
      </div>

      {/* Hotspot dialog */}
      <Dialog open={!!hotspot} onOpenChange={(v) => !v && setHotspot(null)}>
        <DialogContent
          className="bg-[#0A0A0A] border-[#D4AF37]/60 text-[#F5F5F5] max-w-md"
          data-testid="hotspot-dialog"
        >
          {info && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
                    {Icon && <Icon size={20} weight="fill" />}
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                      {info.kicker}
                    </div>
                    <DialogTitle className="font-serif text-2xl mt-0.5 text-[#F5F5F5]">
                      {info.title}
                    </DialogTitle>
                  </div>
                </div>
              </DialogHeader>
              <p className="text-sm text-[#C7C7C7] leading-relaxed mt-2">{info.body}</p>
              <div className="mt-4 flex items-center gap-2 text-xs text-[#F0C84B]">
                <Cube size={14} weight="fill" />
                {info.proof}
              </div>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <a
                  href={`tel:+91${BRAND.phoneDigits}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-md bg-[#D4AF37] text-[#0A0A0A] font-semibold hover:bg-[#F0C84B]"
                  data-testid="hotspot-call"
                >
                  <Phone size={16} weight="fill" /> Call Ashok Kumar
                </a>
                <button
                  onClick={() => {
                    setHotspot(null);
                    setWaOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-md border border-[#25D366] text-[#25D366] hover:bg-[#0e1e13]"
                  data-testid="hotspot-whatsapp"
                >
                  <WhatsappLogo size={16} weight="fill" /> WhatsApp
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RoomPill({ active, onClick, icon: Icon, label, testid }) {
  return (
    <button
      onClick={onClick}
      data-testid={testid}
      className={`inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full backdrop-blur border transition-colors ${
        active
          ? "bg-[#D4AF37] text-[#0A0A0A] border-[#D4AF37]"
          : "bg-[#0A0A0A]/70 text-[#F5F5F5] border-[#2A2A2A] hover:border-[#D4AF37]"
      }`}
    >
      <span
        className={`w-7 h-7 rounded-full flex items-center justify-center ${
          active ? "bg-[#0A0A0A] text-[#D4AF37]" : "bg-[#141414] text-[#D4AF37]"
        }`}
      >
        <Icon size={14} weight="fill" />
      </span>
      <span className="text-xs tracking-[0.14em] uppercase">{label}</span>
    </button>
  );
}
