import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Key, ShieldCheck, Sparkle, Info, MapPin, ArrowCounterClockwise } from "@phosphor-icons/react";
import { API, BRAND, LOCATIONS } from "@/lib/constants";

export default function Settings() {
  const [key, setKey] = useState("");
  const [useEmergent, setUseEmergent] = useState(true);
  const [landmarks, setLandmarks] = useState({});
  const [defaults, setDefaults] = useState({});
  const [saving, setSaving] = useState(false);
  const [savingLandmarks, setSavingLandmarks] = useState(false);

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then(({ data }) => {
        setKey(data.gemini_api_key || "");
        setUseEmergent(data.use_emergent_key !== false);
        setLandmarks(data.landmarks || {});
      })
      .catch(() => {});
    axios
      .get(`${API}/landmarks`)
      .then(({ data }) => setDefaults(data.defaults || {}))
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await axios.post(`${API}/settings`, {
        gemini_api_key: key || null,
        use_emergent_key: useEmergent,
        landmarks,
      });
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
      await axios.post(`${API}/settings`, {
        gemini_api_key: key || null,
        use_emergent_key: useEmergent,
        landmarks,
      });
      toast.success("Landmark cues saved");
    } catch {
      toast.error("Could not save landmarks");
    } finally {
      setSavingLandmarks(false);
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
