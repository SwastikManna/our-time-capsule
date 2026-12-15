import { useAuth } from "@/hooks/useAuth";
import { useMood } from "@/hooks/useMood";

/** The picture chosen for a page in the custom theme, or null when the capsule's own default should show. */
export function useCustomPageImage(page: "home" | "timeline" | "add" | "settings"): string | null {
  const { activeCapsule } = useAuth();
  const { mood } = useMood();
  if (mood !== "custom") return null;
  const map = activeCapsule?.custom_page_background_images;
  if (!map || typeof map !== "object") return null;
  const value = (map as Record<string, unknown>)[page];
  return typeof value === "string" && value ? value : null;
}
