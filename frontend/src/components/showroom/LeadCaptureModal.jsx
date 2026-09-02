import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HandHeart, WhatsappLogo, X } from "@phosphor-icons/react";
import { API, BRAND } from "@/lib/constants";

const AREAS = ["Wakad", "Ravet", "Hinjewadi", "Moshi", "Pimple Saudagar", "PCMC", "Chakan", "Other Pune area"];
const STORAGE_KEY = "sagateshwar-lead-state-v1";
const DELAY_MS = 20_000;

export default function LeadCaptureModal({ trigger }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [interest, setInterest] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Auto-open after DELAY_MS unless previously dismissed / submitted
  useEffect(() => {
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {}
    if (state.submitted || state.dismissedAt) return;
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  // Allow external trigger (e.g., from hotspot dialog)
  useEffect(() => {
    if (trigger) setOpen(true);
  }, [trigger]);

  const dismiss = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ dismissedAt: Date.now() })
      );
    } catch {}
    setOpen(false);
  };

  const submit = async () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error("Please share your name");
      return;
    }
    if (!area) {
      toast.error("Pick your Pune area");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API}/leads`, {
        name: name.trim(),
        area,
        interest: interest.trim() || null,
        source: "virtual-showroom",
      });
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ submitted: true, at: Date.now() })
        );
      } catch {}
      toast.success("Thanks! Ashok Kumar's team will WhatsApp you shortly.");
      setOpen(false);

      // Auto-open WhatsApp with a warm follow-up
      const msg = encodeURIComponent(
        `Hi Ashok, I'm ${name.trim()} from ${area}. ${
          interest.trim() ? `Interested in: ${interest.trim()}. ` : ""
        }Please share the earliest site-visit slot.`
      );
      setTimeout(() => {
        window.open(
          `https://wa.me/91${BRAND.phoneDigits}?text=${msg}`,
          "_blank",
          "noopener"
        );
      }, 300);
    } catch (e) {
      const msg = e?.response?.data?.detail || "Something went wrong";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? dismiss() : setOpen(true))}>
      <DialogContent
        className="bg-[#0A0A0A] border-[#D4AF37]/70 text-[#F5F5F5] max-w-md"
        data-testid="lead-capture-modal"
      >
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 shrink-0 rounded-full border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
              <HandHeart size={20} weight="fill" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                Enjoying the walkthrough?
              </div>
              <DialogTitle className="font-serif text-2xl mt-1 text-[#F5F5F5]">
                Let Ashok Kumar plan yours.
              </DialogTitle>
              <DialogDescription className="text-sm text-[#a0a0a0] mt-2">
                Drop your name and Pune area — our team will WhatsApp you a
                site-visit slot and a private catalogue this week.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 mt-3">
          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
              Your name
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rohan Deshpande"
              data-testid="lead-name-input"
              className="mt-2 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1"
            />
          </div>

          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
              Pune area
            </Label>
            <Select value={area} onValueChange={setArea}>
              <SelectTrigger
                data-testid="lead-area-select"
                className="mt-2 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus:ring-[#D4AF37] focus:ring-1"
              >
                <SelectValue placeholder="Pick your area" />
              </SelectTrigger>
              <SelectContent className="bg-[#121212] border-[#2A2A2A] text-[#F5F5F5]">
                {AREAS.map((a) => (
                  <SelectItem
                    key={a}
                    value={a}
                    className="focus:bg-[#1c1c1c] focus:text-[#D4AF37]"
                    data-testid={`lead-area-option-${a.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[10px] uppercase tracking-[0.22em] text-[#a0a0a0]">
              Interested in (optional)
            </Label>
            <Input
              value={interest}
              onChange={(e) => setInterest(e.target.value)}
              placeholder="Modular kitchen · wardrobe · full turnkey"
              data-testid="lead-interest-input"
              className="mt-2 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-11 focus-visible:ring-[#D4AF37] focus-visible:ring-1"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button
            onClick={submit}
            disabled={submitting}
            data-testid="lead-submit-button"
            className="flex-1 h-11 bg-[#25D366] text-[#0A0A0A] hover:bg-[#2FE175] font-semibold"
          >
            <WhatsappLogo size={16} weight="fill" className="mr-2" />
            {submitting ? "Sending…" : "Send & open WhatsApp"}
          </Button>
          <button
            onClick={dismiss}
            data-testid="lead-dismiss-button"
            className="text-xs text-[#7a7a7a] hover:text-[#F5F5F5] px-3 py-2 sm:self-center inline-flex items-center gap-1"
          >
            <X size={12} /> Maybe later
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
