import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Heart } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MoodProvider } from "@/hooks/useMood";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/Navbar";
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

const queryClient = new QueryClient();

function AppShell() {
  const { session, hasCapsule, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen floral-bg-deep floral-vignette flex items-center justify-center">
        <Heart className="w-10 h-10 text-primary fill-primary animate-heartbeat" />
      </div>
    );
  }

  const showProtectedApp = !!session && hasCapsule;

  return (
    <BrowserRouter>
      {showProtectedApp && (
        <>
          <FloatingHearts />
          <Navbar />
        </>
      )}
      <Routes>
        {showProtectedApp ? (
          <>
            <Route path="/" element={<Index />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/add" element={<AddEventPage />} />
            <Route path="/edit/:id" element={<EditEventPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/customize" element={<CustomizePage />} />
            <Route path="*" element={<NotFound />} />
          </>
        ) : (
          <Route path="*" element={session ? <CapsuleSetupPage /> : <AuthPage />} />
        )}
      </Routes>
    </BrowserRouter>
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
