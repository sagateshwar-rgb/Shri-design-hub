import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Phone, WhatsappLogo, Warning } from "@phosphor-icons/react";
import { API, BRAND } from "@/lib/constants";

/**
 * Public, unauthenticated preview of a generated blog. Any owner-shared token
 * loads /preview/:token and renders the rich HTML with CTAs.
 */
export default function Preview() {
  const { token } = useParams();
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    axios
      .get(`${API}/preview/${token}`)
      .then(({ data }) => setState({ loading: false, data, error: null }))
      .catch((e) =>
        setState({
          loading: false,
          data: null,
          error: e?.response?.data?.detail || "Preview not found",
        })
      );
  }, [token]);

  if (state.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-[#a0a0a0]">
        Loading preview…
      </div>
    );
  }

  if (state.error || !state.data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0A0A0A] text-[#F5F5F5] px-6 text-center">
        <Warning size={40} className="text-[#D4AF37] mb-4" weight="fill" />
        <div className="font-serif text-2xl">{state.error || "Preview unavailable"}</div>
        <a
          href={`tel:+91${BRAND.phoneDigits}`}
          className="mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-md bg-[#D4AF37] text-[#0A0A0A] font-semibold"
        >
          <Phone size={16} weight="fill" /> Speak with Ashok Kumar
        </a>
      </div>
    );
  }

  const { category, location, assets, expires_at } = state.data;
  const expires = new Date(expires_at);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5]" data-testid="preview-page">
      <header className="border-b border-[#1a1a1a] bg-[#0A0A0A]">
        <div className="mx-auto max-w-3xl px-6 py-6 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
              Owner preview · Shri Sagateshwar India
            </div>
            <div className="font-serif text-xl mt-1">
              {category} · {location}, Pune
            </div>
          </div>
          <a
            href={`https://wa.me/91${BRAND.phoneDigits}?text=${encodeURIComponent(
              `Hi Ashok, I saw the preview for the ${category} in ${location} — please share the site-visit slot.`
            )}`}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#25D366] text-[#0A0A0A] text-sm font-semibold hover:bg-[#2FE175]"
          >
            <WhatsappLogo size={14} weight="fill" /> Message on WhatsApp
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        <article
          className="blog-preview"
          dangerouslySetInnerHTML={{ __html: assets.blog_html }}
        />

        <div className="mt-10 rounded-lg border border-[#D4AF37]/60 bg-[#141005] p-6 text-center">
          <div className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
            Direct with the founder
          </div>
          <div className="font-serif text-2xl mt-1">Speak with Ashok Kumar</div>
          <div className="text-sm text-[#a0a0a0] mt-2">
            Zero middlemen · 45-day handover · 100% BWP Marine Plywood
          </div>
          <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`tel:+91${BRAND.phoneDigits}`}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md bg-[#D4AF37] text-[#0A0A0A] font-semibold"
            >
              <Phone size={16} weight="fill" /> {BRAND.phone}
            </a>
            <a
              href="https://sagateshwar.in"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md border border-[#D4AF37] text-[#D4AF37]"
            >
              sagateshwar.in
            </a>
          </div>
        </div>

        <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a] text-center mt-6">
          Preview link expires {expires.toLocaleDateString()}
        </div>
      </main>
    </div>
  );
}
