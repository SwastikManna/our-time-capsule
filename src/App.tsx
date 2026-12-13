import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MoodProvider } from "@/hooks/useMood";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/Navbar";
import AccountNavbar from "@/components/AccountNavbar";
import AccountShell from "@/components/AccountShell";
import CapsuleRouteGuard from "@/components/CapsuleRouteGuard";
import FloatingHearts from "@/components/FloatingHearts";
import Index from "./pages/Index";
import TimelinePage from "./pages/TimelinePage";
import GalleryPage from "./pages/GalleryPage";
import AddEventPage from "./pages/AddEventPage";
import EditEventPage from "./pages/EditEventPage";
import AuthPage from "./pages/AuthPage";
import CapsuleSetupPage from "./pages/CapsuleSetupPage";
import SettingsPage from "./pages/SettingsPage";
import CustomizePage from "./pages/CustomizePage";
import NotFound from "./pages/NotFound";
import PublicLandingPage from "./pages/PublicLandingPage";
import MyProfilePage from "./pages/MyProfilePage";
import ActivityPage from "./pages/ActivityPage";
import AccountSettingsPage from "./pages/AccountSettingsPage";
import CreateCapsulePage from "./pages/CreateCapsulePage";
import JoinCapsulePage from "./pages/JoinCapsulePage";

const queryClient = new QueryClient();

function AppShell() {
  const { session, isLoading } = useAuth();

  return (
    <BrowserRouter>
      <AuthedRouting sessionExists={!!session} isLoading={isLoading} />
    </BrowserRouter>
  );
}

function AuthedRouting({ sessionExists, isLoading }: { sessionExists: boolean; isLoading: boolean }) {
  const { pathname } = useLocation();

  // No loading animation. The public landing page shows straight away, and every other page waits
  // (on a plain dark screen) until we know whether someone is signed in, so nobody gets bounced around.
  if (isLoading && pathname !== "/" && pathname !== "/landing") {
    return <div className="min-h-screen bg-[#140b24]" />;
  }

  if (sessionExists && pathname.startsWith("/capsule/")) {
    return (
      <>
        <FloatingHearts />
        <Navbar />
        <Routes>
          <Route path="/capsule/:capsuleId" element={<CapsuleRouteGuard />}>
            <Route index element={<Navigate to="home" replace />} />
            <Route path="home" element={<Index />} />
            <Route path="timeline" element={<TimelinePage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="add" element={<AddEventPage />} />
            <Route path="edit/:id" element={<EditEventPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="customize" element={<CustomizePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/app/profile" replace />} />
        </Routes>
      </>
    );
  }

  if (sessionExists && pathname.startsWith("/app/")) {
    return (
      <AccountShell>
        <AccountNavbar />
        <Routes>
          <Route path="/app/dashboard" element={<Navigate to="/app/profile" replace />} />
          <Route path="/app/profile" element={<MyProfilePage />} />
          <Route path="/app/capsules" element={<Navigate to="/app/profile" replace />} />
          <Route path="/app/capsules/new" element={<CreateCapsulePage />} />
          <Route path="/app/capsules/join" element={<JoinCapsulePage />} />
          <Route path="/app/activity" element={<ActivityPage />} />
          <Route path="/app/settings" element={<AccountSettingsPage />} />
          <Route path="*" element={<Navigate to="/app/profile" replace />} />
        </Routes>
      </AccountShell>
    );
  }

  return (
    <Routes>
      {!sessionExists ? (
        <>
          <Route path="/" element={<PublicLandingPage />} />
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="*" element={<PublicLandingPage />} />
        </>
      ) : (
        <>
          {/* Signed-in visitors also see the landing page first; its buttons lead them on to their capsule or profile. */}
          <Route path="/" element={<PublicLandingPage />} />
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/auth" element={<Navigate to="/app/profile" replace />} />
          <Route path="/setup" element={<CapsuleSetupPage />} />
          <Route path="*" element={<Navigate to="/app/profile" replace />} />
        </>
      )}
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <MoodProvider>
          <Toaster />
          <Sonner />
          <AppShell />
        </MoodProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
