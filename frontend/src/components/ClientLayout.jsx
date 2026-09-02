import { Outlet } from "react-router-dom";
import ModeToggle from "@/components/ModeToggle";

/**
 * Fullscreen client-facing shell — no sidebar, just the mode toggle floating on top.
 */
export default function ClientLayout() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] relative">
      <ModeToggle />
      <Outlet />
    </div>
  );
}
