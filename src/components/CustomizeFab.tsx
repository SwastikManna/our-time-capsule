import { Link, useLocation } from "react-router-dom";
import { Palette } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { isPreviewFrame } from "@/lib/themePreview";

/** Floating Customize button pinned to the bottom-right corner, like Google's feedback button. */
export default function CustomizeFab() {
  const { activeCapsule, isCapsuleAdmin } = useAuth();
  const { pathname } = useLocation();

  if (!activeCapsule || !isCapsuleAdmin) return null;
  if (isPreviewFrame()) return null;
  if (pathname.endsWith("/customize")) return null;

  return (
    <Link
      to={`/capsule/${activeCapsule.id}/customize`}
      className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold shadow-elevated transition-transform hover:-translate-y-0.5"
      style={{
        background: "var(--capsule-navbar-color)",
        color: "var(--capsule-navbar-text-color, #ffffff)",
      }}
    >
      <Palette className="h-4 w-4" aria-hidden="true" />
      Customize
    </Link>
  );
}
