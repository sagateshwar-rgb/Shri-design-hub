import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Envelope, PaperPlaneTilt, Clock } from "@phosphor-icons/react";
import { formatDistanceToNow } from "date-fns";
import { API } from "@/lib/constants";

/**
 * Weekly digest card — shows last 7 days performance and lets Ashok Kumar
 * fire the digest email to his inbox with one tap. Delivery is currently
 * MOCKED server-side; wiring Resend/SendGrid later needs no frontend change.
 */
export default function DigestCard() {
  const [preview, setPreview] = useState(null);
  const [lastSent, setLastSent] = useState(null);
  const [sending, setSending] = useState(false);

  const refresh = () => {
    axios.get(`${API}/digest/preview`).then(({ data }) => setPreview(data)).catch(() => {});
    axios
      .get(`${API}/digest/last-sent`)
      .then(({ data }) => setLastSent(data.last_sent_at))
      .catch(() => {});
  };

  useEffect(refresh, []);

  const send = async () => {
    setSending(true);
    try {
      const { data } = await axios.post(`${API}/digest/send`);
      setLastSent(data.sent_at);
      toast.success(`Digest queued for ${data.recipient}`);
    } catch {
      toast.error("Could not queue digest");
    } finally {
      setSending(false);
    }
  };

  if (!preview) {
    return (
      <div className="rounded-lg border border-[#2A2A2A] bg-[#0f0f0f] p-6 h-40 shimmer" />
    );
  }

  return (
    <div
      className="rounded-lg border border-[#2A2A2A] bg-[#0f0f0f] p-5"
      data-testid="digest-card"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Envelope size={16} weight="fill" className="text-[#D4AF37]" />
          <div className="text-xs uppercase tracking-[0.22em] text-[#a0a0a0]">
            Weekly Digest
          </div>
        </div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-[#7a7a7a] flex items-center gap-1">
          <Clock size={11} />
          {lastSent
            ? `Sent ${formatDistanceToNow(new Date(lastSent), { addSuffix: true })}`
            : "Not sent yet"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Metric label="Campaigns" value={preview.campaigns_count} />
        <Metric label="New Leads" value={preview.leads_count} />
      </div>

      {preview.top_locations.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a] mb-1.5">
            Hot Pune areas
          </div>
          <div className="flex flex-wrap gap-1.5">
            {preview.top_locations.map((l) => (
              <span
                key={l.location}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#141005] border border-[#3a2a10] text-[#F0C84B]"
              >
                {l.location}
                <span className="text-[#7a7a7a]">·</span>
                <span className="text-[#D4AF37] font-semibold">{l.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={send}
        disabled={sending}
        data-testid="digest-send-button"
        className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-md bg-[#D4AF37] text-[#0A0A0A] font-semibold hover:bg-[#F0C84B] disabled:opacity-70"
      >
        <PaperPlaneTilt size={14} weight="fill" />
        {sending ? "Queueing…" : "Email digest to Ashok Kumar"}
      </button>
      <p className="text-[10px] text-[#7a7a7a] mt-2 text-center leading-relaxed">
        Delivery is currently mocked · a real Resend/SendGrid wire-up flips this on.
      </p>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-md bg-[#141414] border border-[#2A2A2A] px-3 py-2">
      <div className="text-[9px] uppercase tracking-[0.2em] text-[#7a7a7a]">{label}</div>
      <div className="font-serif text-2xl text-[#D4AF37] leading-tight">{value}</div>
    </div>
  );
}
