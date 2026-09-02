import { NavLink, useLocation } from "react-router-dom";
import { Cube, Sparkle, ArrowRight } from "@phosphor-icons/react";
import { BRAND } from "@/lib/constants";

/**
 * Prominent top banner. Always visible, high-contrast, oversized targets so
 * visitors can jump between the public 3D Virtual Showroom and the admin
 * Marketing Command Deck without hunting for an icon.
 */
export default function ModeToggle() {
  const loc = useLocation();
  const isAdmin = loc.pathname.startsWith("/admin");

  return (
    <div
      className="sticky top-0 left-0 right-0 z-50 bg-[#0A0A0A]/95 backdrop-blur border-b border-[#2A2A2A]"
      data-testid="mode-toggle-banner"
    >
      <div className="mx-auto max-w-[1400px] px-4 md:px-8 h-16 md:h-[72px] flex items-center justify-between gap-3">
        <a
          href="/"
          data-testid="brand-mark"
          className="flex items-center gap-2 text-[#D4AF37] shrink-0"
        >
          <Sparkle weight="fill" size={20} />
          <span className="font-serif text-lg md:text-xl text-[#F5F5F5] whitespace-nowrap">
            Sagateshwar
          </span>
          <span className="hidden lg:inline text-[10px] uppercase tracking-[0.24em] text-[#7a7a7a] ml-3">
            {BRAND.tagline}
          </span>
        </a>

        <div className="flex items-center gap-2 md:gap-3">
          <NavLink
            to="/"
            data-testid="mode-toggle-showroom"
            className={`inline-flex items-center gap-2 h-11 md:h-12 px-4 md:px-6 rounded-lg text-xs md:text-sm font-semibold tracking-wide transition-colors ${
              !isAdmin
                ? "bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B]"
                : "bg-transparent text-[#F5F5F5] border border-[#2A2A2A] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            }`}
          >
            <Cube size={16} weight={!isAdmin ? "fill" : "regular"} />
            <span className="hidden sm:inline">Switch to 3D Virtual Showroom</span>
            <span className="sm:hidden">3D Showroom</span>
          </NavLink>
          <NavLink
            to="/admin"
            data-testid="mode-toggle-admin"
            className={`inline-flex items-center gap-2 h-11 md:h-12 px-4 md:px-6 rounded-lg text-xs md:text-sm font-semibold tracking-wide transition-colors ${
              isAdmin
                ? "bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#F0C84B]"
                : "bg-transparent text-[#F5F5F5] border border-[#2A2A2A] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            }`}
          >
            <Sparkle size={16} weight={isAdmin ? "fill" : "regular"} />
            <span className="hidden sm:inline">Open Marketing Command Deck</span>
            <span className="sm:hidden">Command Deck</span>
            {!isAdmin && <ArrowRight size={14} weight="bold" className="opacity-60" />}
          </NavLink>
        </div>
      </div>
    </div>
  );
}
