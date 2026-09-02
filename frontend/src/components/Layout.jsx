import { NavLink, Outlet, useLocation } from "react-router-dom";
import { House, ClockCounterClockwise, GearSix, Phone, Sparkle } from "@phosphor-icons/react";
import { BRAND } from "@/lib/constants";

const navItems = [
  { to: "/", label: "Command Deck", icon: House, testid: "nav-dashboard" },
  { to: "/history", label: "Campaign History", icon: ClockCounterClockwise, testid: "nav-history" },
  { to: "/settings", label: "Settings", icon: GearSix, testid: "nav-settings" },
];

export default function Layout() {
  const loc = useLocation();
  return (
    <div className="min-h-screen flex bg-[#0A0A0A] text-[#F5F5F5]">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-[#1a1a1a] bg-[#0A0A0A]">
        <div className="px-6 pt-8 pb-6 border-b border-[#1a1a1a]">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Sparkle weight="fill" size={22} />
            <span className="text-xs uppercase tracking-[0.28em]">Sagateshwar</span>
          </div>
          <h1 className="font-serif text-[26px] leading-tight mt-3 text-[#F5F5F5]">
            {BRAND.name}
          </h1>
          <p className="text-xs text-[#7a7a7a] mt-2">{BRAND.tagline}</p>
        </div>
        <nav className="flex-1 px-3 py-6 flex flex-col gap-1">
          {navItems.map((item) => {
            const active = loc.pathname === item.to;
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                data-testid={item.testid}
                className={`group flex items-center gap-3 px-4 py-3 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-[#141414] text-[#D4AF37] border border-[#2a2a2a]"
                    : "text-[#a0a0a0] hover:text-[#F5F5F5] hover:bg-[#101010] border border-transparent"
                }`}
              >
                <Icon size={18} weight={active ? "fill" : "regular"} />
                <span className="tracking-wide">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="px-6 py-5 border-t border-[#1a1a1a]">
          <div className="text-[11px] uppercase tracking-[0.22em] text-[#7a7a7a] mb-2">Owner Line</div>
          <a
            href={`tel:+91${BRAND.phoneDigits}`}
            className="flex items-center gap-2 text-sm text-[#F5F5F5] hover:text-[#D4AF37] transition-colors"
            data-testid="sidebar-owner-phone"
          >
            <Phone size={16} weight="fill" className="text-[#D4AF37]" />
            {BRAND.phone}
          </a>
          <div className="text-xs text-[#7a7a7a] mt-1">{BRAND.owner}</div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-20 bg-[#0A0A0A]/95 backdrop-blur border-b border-[#1a1a1a]">
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Sparkle weight="fill" size={18} />
            <span className="font-serif text-lg">Sagateshwar</span>
          </div>
          <div className="flex gap-1">
            {navItems.map((item) => {
              const active = loc.pathname === item.to;
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  data-testid={`${item.testid}-mobile`}
                  className={`p-2 rounded-md ${active ? "bg-[#141414] text-[#D4AF37]" : "text-[#a0a0a0]"}`}
                >
                  <Icon size={20} weight={active ? "fill" : "regular"} />
                </NavLink>
              );
            })}
          </div>
        </div>
      </div>

      <main className="flex-1 lg:ml-0 pt-16 lg:pt-0 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
