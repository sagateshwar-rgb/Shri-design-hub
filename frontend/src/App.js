import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import History from "@/pages/History";
import Leads from "@/pages/Leads";
import Reviews from "@/pages/Reviews";
import Settings from "@/pages/Settings";
import Preview from "@/pages/Preview";

export default function App() {
  return (
    <div className="App dark">
      <BrowserRouter>
        <Routes>
          {/* Public preview — no admin chrome */}
          <Route path="/preview/:token" element={<Preview />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "#121212",
            color: "#F5F5F5",
            border: "1px solid #2A2A2A",
          },
        }}
      />
    </div>
  );
}
