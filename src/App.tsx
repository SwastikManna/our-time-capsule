import { Suspense, lazy } from "react";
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
import CustomizeFab from "@/components/CustomizeFab";
import PublicLandingPage from "./pages/PublicLandingPage";

// Pages other than the landing page are loaded on demand to keep the first download small.
const Index = lazy(() => import("./pages/Index"));
const TimelinePage = lazy(() => import("./pages/TimelinePage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const AddEventPage = lazy(() => import("./pages/AddEventPage"));
const EditEventPage = lazy(() => import("./pages/EditEventPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const CustomizePage = lazy(() => import("./pages/CustomizePage"));
const MyProfilePage = lazy(() => import("./pages/MyProfilePage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const CreateCapsulePage = lazy(() => import("./pages/CreateCapsulePage"));
const JoinCapsulePage = lazy(() => import("./pages/JoinCapsulePage"));

const queryClient = new QueryClient();

// Plain placeholder while a page chunk loads; the navbars stay on screen around it.
const pageFallback = <div className="min-h-[60vh]" />;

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
        <CustomizeFab />
        <Suspense fallback={pageFallback}>
          <Routes>
            <Route path="/capsule/:capsuleId" element={<CapsuleRouteGuard />}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<Index />} />
              <Route path="timeline" element={<TimelinePage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="gallery" element={<Navigate to="../home" replace />} />
              <Route path="add" element={<AddEventPage />} />
              <Route path="edit/:id" element={<EditEventPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="customize" element={<CustomizePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/app/profile" replace />} />
          </Routes>
        </Suspense>
      </>
    );
  }

  if (sessionExists && pathname.startsWith("/app/")) {
    return (
      <AccountShell>
        <AccountNavbar />
        <Suspense fallback={pageFallback}>
          <Routes>
            <Route path="/app/dashboard" element={<Navigate to="/app/profile" replace />} />
            <Route path="/app/profile" element={<MyProfilePage />} />
            <Route path="/app/capsules" element={<Navigate to="/app/profile" replace />} />
            <Route path="/app/capsules/new" element={<CreateCapsulePage />} />
            <Route path="/app/capsules/join" element={<JoinCapsulePage />} />
            <Route path="/app/notifications" element={<NotificationsPage />} />
            <Route path="/app/activity" element={<Navigate to="/app/notifications" replace />} />
            <Route path="/app/settings" element={<Navigate to="/app/profile" replace />} />
            <Route path="*" element={<Navigate to="/app/profile" replace />} />
          </Routes>
        </Suspense>
      </AccountShell>
    );
  }

  return (
    <Suspense fallback={pageFallback}>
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
            <Route path="*" element={<Navigate to="/app/profile" replace />} />
          </>
        )}
      </Routes>
    </Suspense>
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
