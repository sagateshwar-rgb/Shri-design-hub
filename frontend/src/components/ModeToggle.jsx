import { NavLink, useLocation } from "react-router-dom";
import { Cube, Sparkle } from "@phosphor-icons/react";
import { BRAND } from "@/lib/constants";

/**
 * Sits at the very top of every screen. Two elegant pills:
 *   3D Virtual Showroom  (client)   →  /
 *   Marketing Command Deck (admin)  →  /admin
 */
export default function ModeToggle() {
  const loc = useLocation();
  const isAdmin = loc.pathname.startsWith("/admin");

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      <div className="flex justify-between items-center px-5 md:px-8 pt-4">
        <a
          href="/"
          data-testid="brand-mark"
          className="pointer-events-auto flex items-center gap-2 text-[#D4AF37]"
        >
          <Sparkle weight="fill" size={18} />
          <span className="font-serif text-lg text-[#F5F5F5]">Sagateshwar</span>
          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.28em] text-[#7a7a7a] ml-2">
            {BRAND.tagline}
          </span>
        </a>

        <div
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[#2A2A2A] bg-[#0A0A0A]/85 backdrop-blur px-1.5 py-1.5 shadow-[0_8px_30px_-12px_rgba(212,175,55,0.35)]"
          data-testid="mode-toggle-bar"
        >
          <NavLink
            to="/"
            data-testid="mode-toggle-showroom"
            className={`flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-full text-[11px] md:text-xs tracking-[0.14em] uppercase transition-colors ${
              !isAdmin
                ? "bg-[#D4AF37] text-[#0A0A0A] font-semibold"
                : "text-[#a0a0a0] hover:text-[#F5F5F5]"
            }`}
          >
            <Cube size={14} weight={!isAdmin ? "fill" : "regular"} />
            <span className="hidden sm:inline">3D Virtual Showroom</span>
            <span className="sm:hidden">Showroom</span>
          </NavLink>
          <NavLink
            to="/admin"
            data-testid="mode-toggle-admin"
            className={`flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-full text-[11px] md:text-xs tracking-[0.14em] uppercase transition-colors ${
              isAdmin
                ? "bg-[#D4AF37] text-[#0A0A0A] font-semibold"
                : "text-[#a0a0a0] hover:text-[#F5F5F5]"
            }`}
          >
            <Sparkle size={14} weight={isAdmin ? "fill" : "regular"} />
            <span className="hidden sm:inline">Marketing Command Deck</span>
            <span className="sm:hidden">Admin</span>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
