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
      aria-label="Customize"
      title="Customize"
      className="fixed bottom-6 right-6 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full shadow-elevated transition-transform hover:-translate-y-0.5"
      style={{
        background: "var(--capsule-navbar-color)",
        color: "var(--capsule-navbar-text-color, #ffffff)",
      }}
    >
      <Palette className="h-6 w-6" aria-hidden="true" />
    </Link>
  );
}
