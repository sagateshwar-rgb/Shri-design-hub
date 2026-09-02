import { NavLink, Outlet, useLocation } from "react-router-dom";
import { House, ClockCounterClockwise, GearSix, Phone } from "@phosphor-icons/react";
import { BRAND } from "@/lib/constants";
import ModeToggle from "@/components/ModeToggle";

const navItems = [
  { to: "/admin", label: "Command Deck", icon: House, testid: "nav-dashboard", end: true },
  { to: "/admin/history", label: "Campaign History", icon: ClockCounterClockwise, testid: "nav-history" },
  { to: "/admin/settings", label: "Settings", icon: GearSix, testid: "nav-settings" },
];

export default function AdminLayout() {
  const loc = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#F5F5F5]">
      <ModeToggle />
      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-[#1a1a1a] bg-[#0A0A0A]">
          <div className="px-6 py-6 border-b border-[#1a1a1a]">
            <h1 className="font-serif text-[22px] leading-tight text-[#F5F5F5]">
              {BRAND.name}
            </h1>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] mt-2">
              Admin · Command Deck
            </p>
          </div>
          <nav className="flex-1 px-3 py-6 flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  data-testid={item.testid}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-4 py-3 rounded-md text-sm transition-colors ${
                      isActive
                        ? "bg-[#141414] text-[#D4AF37] border border-[#2a2a2a]"
                        : "text-[#a0a0a0] hover:text-[#F5F5F5] hover:bg-[#101010] border border-transparent"
                    }`
                  }
                >
                  <Icon size={18} weight={loc.pathname === item.to ? "fill" : "regular"} />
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

        {/* Mobile bottom nav */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A0A0A]/95 backdrop-blur border-t border-[#1a1a1a]">
          <div className="flex justify-around py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  data-testid={`${item.testid}-mobile`}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-0.5 px-3 py-1 ${
                      isActive ? "text-[#D4AF37]" : "text-[#a0a0a0]"
                    }`
                  }
                >
                  <Icon size={20} />
                  <span className="text-[10px]">{item.label.split(" ")[0]}</span>
                </NavLink>
              );
            })}
          </div>
        </div>

        <main className="flex-1 pb-20 lg:pb-0 min-w-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
