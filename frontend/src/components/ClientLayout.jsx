import { Outlet } from "react-router-dom";
import ModeToggle from "@/components/ModeToggle";

/**
 * Client shell: sticky banner at the top, page content below. No sidebar.
 */
export default function ClientLayout() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col">
      <ModeToggle />
      <div className="flex-1 min-h-0">
        <Outlet />
      </div>
    </div>
  );
}
