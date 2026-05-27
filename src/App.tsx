import { Routes, Route, Navigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/admin/Dashboard";
import VictimsPage from "./pages/admin/VictimsPage";
import EventsPage from "./pages/admin/EventsPage";
import CampaignsPage from "./pages/admin/CampaignsPage";
import AnalyticsPage from "./pages/admin/AnalyticsPage";

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0F1A] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#00D4AA]/30 border-t-[#00D4AA] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/home" element={<Home />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<AdminGuard><Dashboard /></AdminGuard>} />
      <Route path="/admin/victims" element={<AdminGuard><VictimsPage /></AdminGuard>} />
      <Route path="/admin/events" element={<AdminGuard><EventsPage /></AdminGuard>} />
      <Route path="/admin/campaigns" element={<AdminGuard><CampaignsPage /></AdminGuard>} />
      <Route path="/admin/analytics" element={<AdminGuard><AnalyticsPage /></AdminGuard>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
