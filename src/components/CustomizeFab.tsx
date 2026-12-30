import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Check, Palette } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMood, type MoodTheme } from "@/hooks/useMood";
import { supabase } from "@/integrations/supabase/client";
import { isPreviewFrame } from "@/lib/themePreview";
import { toast } from "sonner";

const PRESET_THEMES: Array<{ id: MoodTheme; label: string; color: string }> = [
  { id: "twilight-reverie", label: "Twilight Reverie", color: "#5b4390" },
  { id: "soft-love", label: "Rose Glow", color: "#d63384" },
  { id: "azure-skies", label: "Azure Dreams", color: "#1f8ae0" },
  { id: "golden-memories", label: "Golden Hour", color: "#e79a16" },
  { id: "night-nostalgia", label: "Midnight Whispers", color: "#3d377d" },
  { id: "crimson-velvet", label: "Crimson Romance", color: "#b3122f" },
];

const PAGE_KEYS = ["home", "timeline", "gallery", "add", "settings"] as const;

type SavedThemeLike = Record<string, unknown> & { name: string };

function isStringMap(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return PAGE_KEYS.every((key) => typeof obj[key] === "string");
}

function isNumberMap(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return PAGE_KEYS.every((key) => typeof obj[key] === "number");
}

function uniformMap<T>(value: T): Record<string, T> {
  return { home: value, timeline: value, gallery: value, add: value, settings: value };
}

function asStringMap(value: unknown, fallback: string): Record<string, string> {
  return isStringMap(value) ? { ...value } : uniformMap(fallback);
}

function asNumberMap(value: unknown, fallback: number): Record<string, number> {
  return isNumberMap(value) ? { ...value } : uniformMap(fallback);
}

function readSavedThemes(value: unknown): SavedThemeLike[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is SavedThemeLike => {
    if (!item || typeof item !== "object") return false;
    const theme = item as Record<string, unknown>;
    return (
      typeof theme.name === "string" &&
      typeof theme.heroTitleColor === "string" &&
      isStringMap(theme.pageBackgrounds) &&
      isStringMap(theme.pageTextColors)
    );
  });
}

function buildSavedThemePatch(theme: SavedThemeLike) {
  const navbarColors = asStringMap(theme.pageNavbarColors, "#da4f8e");
  const navbarTextColors = asStringMap(theme.pageNavbarTextColors, "#fff1f7");
  const backgrounds = asStringMap(theme.pageBackgrounds, "#f7b1cf");
  const surfaces = asStringMap(theme.pageSurfaceColors, backgrounds.home);
  const texts = asStringMap(theme.pageTextColors, "#2b1720");
  const images = asStringMap(theme.pageBackgroundImages, "");
  const imagePaths = asStringMap(theme.pageBackgroundImagePaths, "");
  const bgOpacities = asNumberMap(theme.pageBackgroundOpacities, 0.68);
  const surfaceOpacities = asNumberMap(theme.pageSurfaceOpacities, 0.55);
  const brightness = asNumberMap(theme.pageBackgroundBrightness, 1);
  const num = (value: unknown, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const str = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback);
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  return {
    theme_mood: "custom",
    active_custom_theme_name: theme.name,
    custom_navbar_color: navbarColors.home,
    custom_navbar_text_color: navbarTextColors.home,
    custom_background_color: backgrounds.home,
    custom_text_color: texts.home,
    custom_background_opacity: clamp(bgOpacities.home, 0, 1),
    custom_hero_title_color: str(theme.heroTitleColor, "#ffffff"),
    custom_hero_brightness: clamp(num(theme.heroBrightness, 1), 0.4, 1.8),
    custom_hero_overlay_opacity: clamp(num(theme.heroImageOpacity, 0.3), 0, 1),
    custom_hero_mist_opacity: clamp(num(theme.heroMistOpacity, 0.16), 0, 1),
    custom_highlight_color: str(theme.highlightColor, "#ec4899"),
    custom_page_navbar_colors: navbarColors,
    custom_page_navbar_text_colors: navbarTextColors,
    custom_page_backgrounds: backgrounds,
    custom_page_background_opacities: bgOpacities,
    custom_page_surface_colors: surfaces,
    custom_page_surface_opacities: surfaceOpacities,
    custom_page_background_brightness: brightness,
    custom_font_family: str(theme.fontFamily, "serif"),
    custom_font_scale: str(theme.fontScale, "default"),
    custom_page_text_colors: texts,
    custom_page_background_images: images,
    custom_page_background_image_paths: imagePaths,
  };
}

/** Theme bookmark in the bottom-right corner (clear of the MEMBERS drawer):
 *  clicking opens a small drop-up with the preset themes, your saved theme sets,
 *  and Your Own World, which leads to the Customize page. Opening it closes the
 *  members drawer, and vice versa. The inactive group (presets while a saved
 *  theme is active, saved themes while a preset is showing) is dimmed. */
export default function CustomizeFab() {
  const { activeCapsule, isCapsuleAdmin, refreshCapsules } = useAuth();
  const { mood, setMood } = useMood();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // Opening this drawer closes the MEMBERS drawer (and vice versa, via the
  // "otc-close-fab-drawer" event the members bookmark dispatches).
  useEffect(() => {
    const onClose = () => setOpen(false);
    window.addEventListener("otc-close-fab-drawer", onClose);
    return () => window.removeEventListener("otc-close-fab-drawer", onClose);
  }, []);

  const toggleOpen = () => {
    if (!open) {
      window.dispatchEvent(new CustomEvent("otc-close-members-drawer"));
    }
    setOpen(!open);
  };

  if (!activeCapsule || !isCapsuleAdmin) return null;
  if (isPreviewFrame()) return null;
  if (pathname.endsWith("/customize")) return null;

  // FAB hue always follows the active mood directly (preset gradients match the
  // navbar gradients in CapsuleHeader.css), so it can never drift out of sync
  // with the CSS variables. Custom keeps using the capsule's own colours.
  const fabBackground =
    mood === "custom"
      ? "var(--capsule-navbar-color)"
      : mood === "twilight-reverie"
        ? "linear-gradient(135deg, hsl(258 42% 30%), hsl(275 40% 22%))"
        : mood === "azure-skies"
          ? "linear-gradient(135deg, hsl(207 68% 38%), hsl(217 72% 32%))"
          : mood === "golden-memories"
            ? "linear-gradient(135deg, hsl(42 72% 42%), hsl(28 78% 32%))"
            : mood === "night-nostalgia"
              ? "linear-gradient(135deg, hsl(252 42% 20%), hsl(222 48% 13%))"
              : mood === "crimson-velvet"
                ? "linear-gradient(135deg, hsl(352 52% 27%), hsl(342 50% 19%))"
                : "linear-gradient(135deg, hsl(332 62% 44%), hsl(318 60% 36%))";
  const fabForeground =
    mood === "custom"
      ? "var(--capsule-navbar-text-color, #ffffff)"
      : mood === "golden-memories"
        ? "#fff7e8"
        : "#ffffff";

  const savedThemes = readSavedThemes(activeCapsule.custom_themes);
  const activeSavedThemeName =
    mood === "custom" ? activeCapsule.active_custom_theme_name : null;
  const savedActive = !!activeSavedThemeName;

  const itemStyle = (active: boolean) =>
    active
      ? { background: "color-mix(in srgb, var(--capsule-navbar-color) 26%, transparent)" }
      : undefined;

  const applySavedTheme = async (theme: SavedThemeLike) => {
    setOpen(false);
    try {
      const { data, error } = await supabase
        .from("capsules")
        .update(buildSavedThemePatch(theme))
        .eq("id", activeCapsule.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Could not apply this theme set");
      setMood("custom");
      await refreshCapsules();
      toast.success(`Applied "${theme.name}"`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not apply this theme set");
    }
  };

  const headingStyle = {
    color: "color-mix(in srgb, hsl(var(--card-foreground)) 88%, hsl(var(--card)) 12%)",
  } as const;

  return (
    <div className={`otc-fab-drawer${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div className="otc-fab-panel-wrap">
        <div
          id="otc-fab-panel"
          className="otc-fab-panel"
          style={{
            background:
              "linear-gradient(160deg, color-mix(in srgb, var(--capsule-navbar-color) 46%, hsl(var(--card)) 54%), color-mix(in srgb, var(--capsule-navbar-color) 30%, hsl(var(--card)) 70%))",
            borderColor: "color-mix(in srgb, var(--capsule-navbar-color) 55%, transparent)",
            color: "hsl(var(--card-foreground))",
            backdropFilter: "blur(14px)",
          }}
          role="menu"
          aria-label="Theme"
        >
            <p className="px-2 pb-1 pt-1 text-xs font-semibold" style={headingStyle}>
              Theme
            </p>
            <div
              className="flex flex-col gap-1"
              style={{ opacity: savedActive ? 0.45 : 1, transition: "opacity 0.25s ease" }}
            >
              {PRESET_THEMES.map((theme) => {
                const active = mood === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                    style={{ ...itemStyle(active), fontWeight: active ? 600 : undefined }}
                    onClick={() => {
                      setMood(theme.id);
                      setOpen(false);
                    }}
                  >
                    <span
                      className="h-3 w-3 flex-none rounded-full border border-white/40"
                      style={{ background: theme.color }}
                      aria-hidden="true"
                    />
                    <span className="flex-1">{theme.label}</span>
                    {active && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <div className="my-1 h-px bg-border/70" aria-hidden="true" />
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
              style={{ ...itemStyle(mood === "custom"), fontWeight: mood === "custom" ? 600 : undefined }}
              onClick={() => {
                setOpen(false);
                navigate(`/capsule/${activeCapsule.id}/customize`);
              }}
            >
              <Palette className="h-4 w-4 flex-none" aria-hidden="true" />
              <span className="flex-1">Your Own World</span>
              {mood === "custom" && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
            </button>
            <div className="my-1 h-px bg-border/70" aria-hidden="true" />
            <div
              className="flex flex-col gap-1"
              style={{ opacity: savedActive ? 1 : 0.45, transition: "opacity 0.25s ease" }}
            >
              <p className="px-2 pb-1 pt-1 text-xs font-semibold" style={headingStyle}>
                Saved Themes
              </p>
              {savedThemes.length === 0 ? (
                <p className="px-3 py-1 text-xs" style={headingStyle}>
                  No saved themes yet
                </p>
              ) : (
                savedThemes.map((theme) => {
                  const active = activeSavedThemeName === theme.name;
                  return (
                    <button
                      key={theme.name}
                      type="button"
                      role="menuitem"
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      style={{ ...itemStyle(active), fontWeight: active ? 600 : undefined }}
                      onClick={() => void applySavedTheme(theme)}
                    >
                      <Bookmark className="h-4 w-4 flex-none" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{theme.name}</span>
                      {active && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
                    </button>
                  );
                })
              )}
            </div>
        </div>
      </div>
      <button
        type="button"
        aria-label="Customize"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="otc-fab-panel"
        title="Customize"
        onClick={toggleOpen}
        className="otc-fab-bookmark"
        style={{ background: fabBackground, color: fabForeground }}
      >
        <Palette className="otc-fab-bookmark-icon" aria-hidden="true" />
      </button>
    </div>
  );
}
