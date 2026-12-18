import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { isPreviewFrame } from "@/lib/themePreview";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type MoodTheme =
  | "twilight-reverie"
  | "soft-love"
  | "azure-skies"
  | "golden-memories"
  | "night-nostalgia"
  | "crimson-velvet"
  | "custom";

interface MoodContextType {
  mood: MoodTheme;
  setMood: (mood: MoodTheme) => void;
}

const MoodContext = createContext<MoodContextType>({
  mood: "soft-love",
  setMood: () => {},
});

export const useMood = () => useContext(MoodContext);

const moodClasses: Record<MoodTheme, string> = {
  "twilight-reverie": "theme-twilight",
  "soft-love": "",
  "azure-skies": "theme-azure",
  "golden-memories": "theme-golden",
  "night-nostalgia": "theme-night",
  "crimson-velvet": "theme-crimson",
  custom: "",
};

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return `rgba(255, 255, 255, ${alpha})`;

  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexToHslTriplet(hex: string) {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return null;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return `${h} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function hexLuminance(hex: string) {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return 0.5;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export type CapsuleFontFamily = "serif" | "script" | "sans";
export type CapsuleFontScale = "compact" | "default" | "large";

const FONT_FAMILY_STACKS: Record<CapsuleFontFamily, string> = {
  serif: "'Cormorant Garamond', 'Playfair Display', serif",
  script: "'Dancing Script', 'Cormorant Garamond', cursive",
  sans: "'Nunito', sans-serif",
};

function isFontFamily(value: unknown): value is CapsuleFontFamily {
  return value === "serif" || value === "script" || value === "sans";
}

function isFontScale(value: unknown): value is CapsuleFontScale {
  return value === "compact" || value === "default" || value === "large";
}

function readColorMap(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(obj).filter((entry): entry is [string, string] => typeof entry[1] === "string")
  );
}

function readStringMap(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(obj).filter((entry): entry is [string, string] => typeof entry[1] === "string")
  );
}

function readNumberMap(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(obj).filter((entry): entry is [string, number] => typeof entry[1] === "number")
  );
}

const getDefaultMoodForCapsuleType = (capsuleType: "couple" | "group" | undefined): MoodTheme =>
  capsuleType === "group" ? "azure-skies" : "twilight-reverie";

const moodThemes: MoodTheme[] = [
  "twilight-reverie",
  "soft-love",
  "azure-skies",
  "golden-memories",
  "night-nostalgia",
  "crimson-velvet",
  "custom",
];

function isMoodTheme(value: unknown): value is MoodTheme {
  return typeof value === "string" && (moodThemes as string[]).includes(value);
}

export function MoodProvider({ children }: { children: ReactNode }) {
  const { activeCapsule, refreshCapsules } = useAuth();
  const previewing = isPreviewFrame();
  const [storedMood, setStoredMood] = useState<MoodTheme>(() => {
    const stored = localStorage.getItem("timecapsule-mood");
    return (stored as MoodTheme) || "soft-love";
  });
  // A capsule's saved mood is shared by every member, so it wins over this browser's stored choice.
  // The preview frame never writes the saved mood (setMood below is a no-op there).
  const capsuleMood = isMoodTheme(activeCapsule?.theme_mood) ? activeCapsule.theme_mood : null;
  // In the preview frame, a preset capsule renders as that preset (matching the real
  // page exactly) until the editor sends a draft marked theme_mood:"custom".
  const mood: MoodTheme = previewing ? capsuleMood ?? "custom" : capsuleMood ?? storedMood;
  const setMood = (next: MoodTheme) => {
    if (previewing) return;
    const capsuleId = activeCapsule?.id;
    if (!capsuleId) {
      setStoredMood(next);
      return;
    }
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("capsules")
          .update({ theme_mood: next })
          .eq("id", capsuleId)
          .select("id");
        if (error) throw error;
        if (!data?.length) throw new Error("Theme was not saved");
        setStoredMood(next);
        await refreshCapsules();
      } catch {
        toast.error("Only the capsule owner or an admin can change the shared theme");
      }
    })();
  };

  useEffect(() => {
    const nextDefault = getDefaultMoodForCapsuleType(activeCapsule?.type);

    if (previewing) return;
    setStoredMood((currentMood) => {
      if (
        activeCapsule?.type === "group" &&
        (currentMood === "soft-love" || currentMood === "twilight-reverie")
      ) {
        return "azure-skies";
      }

      if (activeCapsule?.type === "couple" && currentMood === "azure-skies") {
        return "twilight-reverie";
      }

      if (!localStorage.getItem("timecapsule-mood")) {
        return nextDefault;
      }

      return currentMood;
    });
  }, [activeCapsule?.type]);

  useEffect(() => {
    // The preview frame still needs the theme class (it renders the real preset
    // page); only the localStorage writes are skipped there.
    if (!previewing) {
      localStorage.setItem("timecapsule-mood", mood);
      if (mood !== "custom") {
        localStorage.setItem("timecapsule-last-prebuilt-mood", mood);
      }
    }
    const root = document.documentElement;
    root.classList.remove("theme-twilight", "theme-azure", "theme-golden", "theme-night", "theme-crimson");
    const cls = moodClasses[mood];
    if (cls) root.classList.add(cls);
  }, [mood, previewing]);

  useEffect(() => {
    const root = document.documentElement;
    const navbarColor = activeCapsule?.custom_navbar_color;
    const highlightColor = activeCapsule?.custom_highlight_color;
    const backgroundColor = activeCapsule?.custom_background_color;
    const textColor = activeCapsule?.custom_text_color;
    const opacity = activeCapsule?.custom_background_opacity ?? 0.68;
    const pageBackgrounds = readColorMap(activeCapsule?.custom_page_backgrounds);
    const pageTextColors = readColorMap(activeCapsule?.custom_page_text_colors);
    const pageBackgroundImages = readStringMap(activeCapsule?.custom_page_background_images);
    const pageNavbarColors = readColorMap(activeCapsule?.custom_page_navbar_colors);
    const pageBackgroundOpacities = readNumberMap(activeCapsule?.custom_page_background_opacities);
    const pageSurfaceColors = readColorMap(activeCapsule?.custom_page_surface_colors);
    const pageSurfaceOpacities = readNumberMap(activeCapsule?.custom_page_surface_opacities);
    const pageBrightnesses = readNumberMap(activeCapsule?.custom_page_background_brightness);
    const fontFamily = activeCapsule?.custom_font_family;
    const fontScale = activeCapsule?.custom_font_scale;
    const hasCustomTheme = mood === "custom" && Boolean(
      navbarColor ||
        backgroundColor ||
        textColor ||
        Object.keys(pageBackgrounds).length ||
        Object.keys(pageTextColors).length ||
        Object.keys(pageBackgroundImages).length ||
        Object.keys(pageNavbarColors).length ||
        Object.keys(pageBackgroundOpacities).length ||
        Object.keys(pageSurfaceColors).length ||
        Object.keys(pageSurfaceOpacities).length ||
        Object.keys(pageBrightnesses).length ||
        isFontFamily(fontFamily) ||
        isFontScale(fontScale)
    );

    if (!hasCustomTheme) {
      root.classList.remove("capsule-custom-theme");
      root.style.removeProperty("--capsule-navbar-color");
      root.style.removeProperty("--capsule-navbar-text-color");
      root.style.removeProperty("--capsule-background-color");
      root.style.removeProperty("--capsule-background-tint");
      root.style.removeProperty("--capsule-text-color");
      root.style.removeProperty("--capsule-page-home-bg");
      root.style.removeProperty("--capsule-page-gallery-bg");
      root.style.removeProperty("--capsule-page-timeline-bg");
      root.style.removeProperty("--capsule-page-add-bg");
      root.style.removeProperty("--capsule-page-settings-bg");
      root.style.removeProperty("--capsule-page-home-text");
      root.style.removeProperty("--capsule-page-gallery-text");
      root.style.removeProperty("--capsule-page-timeline-text");
      root.style.removeProperty("--capsule-page-add-text");
      root.style.removeProperty("--capsule-page-settings-text");
      root.style.removeProperty("--capsule-page-home-image");
      root.style.removeProperty("--capsule-page-gallery-image");
      root.style.removeProperty("--capsule-page-timeline-image");
      root.style.removeProperty("--capsule-page-add-image");
      root.style.removeProperty("--capsule-page-settings-image");
      root.style.removeProperty("--capsule-page-home-navbar");
      root.style.removeProperty("--capsule-page-gallery-navbar");
      root.style.removeProperty("--capsule-page-timeline-navbar");
      root.style.removeProperty("--capsule-page-add-navbar");
      root.style.removeProperty("--capsule-page-settings-navbar");
      root.style.removeProperty("--capsule-page-home-opacity");
      root.style.removeProperty("--capsule-page-gallery-opacity");
      root.style.removeProperty("--capsule-page-timeline-opacity");
      root.style.removeProperty("--capsule-page-add-opacity");
      root.style.removeProperty("--capsule-page-settings-opacity");
      root.style.removeProperty("--capsule-page-home-tint");
      root.style.removeProperty("--capsule-page-gallery-tint");
      root.style.removeProperty("--capsule-page-timeline-tint");
      root.style.removeProperty("--capsule-page-add-tint");
      root.style.removeProperty("--capsule-page-settings-tint");
      root.style.removeProperty("--capsule-page-home-surface");
      root.style.removeProperty("--capsule-page-gallery-surface");
      root.style.removeProperty("--capsule-page-timeline-surface");
      root.style.removeProperty("--capsule-page-add-surface");
      root.style.removeProperty("--capsule-page-settings-surface");
      root.style.removeProperty("--capsule-page-home-surface-opacity");
      root.style.removeProperty("--capsule-page-gallery-surface-opacity");
      root.style.removeProperty("--capsule-page-timeline-surface-opacity");
      root.style.removeProperty("--capsule-page-add-surface-opacity");
      root.style.removeProperty("--capsule-page-settings-surface-opacity");
      root.style.removeProperty("--capsule-page-home-surface-tint");
      root.style.removeProperty("--capsule-page-gallery-surface-tint");
      root.style.removeProperty("--capsule-page-timeline-surface-tint");
      root.style.removeProperty("--capsule-page-add-surface-tint");
      root.style.removeProperty("--capsule-page-settings-surface-tint");
      root.style.removeProperty("--capsule-highlight-color");
      root.style.removeProperty("--capsule-page-home-brightness");
      root.style.removeProperty("--capsule-page-gallery-brightness");
      root.style.removeProperty("--capsule-page-timeline-brightness");
      root.style.removeProperty("--capsule-page-add-brightness");
      root.style.removeProperty("--capsule-page-settings-brightness");
      root.style.removeProperty("--capsule-font-display");
      root.style.removeProperty("--font-display");
      root.style.removeProperty("--font-body");
      root.style.removeProperty("font-size");
      root.style.removeProperty("--primary");
      root.style.removeProperty("--ring");
      return;
    }

    root.classList.add("capsule-custom-theme");
    const resolvedNavbarColor = (navbarColor as string) ?? "#da4f8e";
    const resolvedBackgroundColor = (backgroundColor as string) ?? "#f7b1cf";
    const resolvedTextColor = (textColor as string) ?? "#2b1720";

    root.style.setProperty("--capsule-navbar-color", resolvedNavbarColor);
    root.style.setProperty(
      "--capsule-navbar-text-color",
      activeCapsule?.custom_navbar_text_color ??
        (hexLuminance(resolvedNavbarColor) > 0.55 ? "#2b1720" : "#ffffff")
    );
    root.style.setProperty("--capsule-background-color", resolvedBackgroundColor);
    root.style.setProperty(
      "--capsule-background-tint",
      hexToRgba(resolvedBackgroundColor, Math.min(Math.max(opacity, 0), 1))
    );
    root.style.setProperty("--capsule-text-color", resolvedTextColor);
    const resolvedHighlight = (highlightColor as string) ?? "#ec4899";
    root.style.setProperty("--capsule-highlight-color", resolvedHighlight);
    const hslPrimary = hexToHslTriplet(resolvedHighlight);
    if (hslPrimary) {
      root.style.setProperty("--primary", hslPrimary);
      root.style.setProperty("--ring", hslPrimary);
    }
    root.style.setProperty("--capsule-page-home-bg", pageBackgrounds.home ?? resolvedBackgroundColor);
    root.style.setProperty("--capsule-page-gallery-bg", pageBackgrounds.gallery ?? resolvedBackgroundColor);
    root.style.setProperty("--capsule-page-timeline-bg", pageBackgrounds.timeline ?? resolvedBackgroundColor);
    root.style.setProperty("--capsule-page-add-bg", pageBackgrounds.add ?? resolvedBackgroundColor);
    root.style.setProperty("--capsule-page-settings-bg", pageBackgrounds.settings ?? resolvedBackgroundColor);
    root.style.setProperty("--capsule-page-home-text", pageTextColors.home ?? resolvedTextColor);
    root.style.setProperty("--capsule-page-gallery-text", pageTextColors.gallery ?? resolvedTextColor);
    root.style.setProperty("--capsule-page-timeline-text", pageTextColors.timeline ?? resolvedTextColor);
    root.style.setProperty("--capsule-page-add-text", pageTextColors.add ?? resolvedTextColor);
    root.style.setProperty("--capsule-page-settings-text", pageTextColors.settings ?? resolvedTextColor);
    root.style.setProperty(
      "--capsule-page-home-image",
      pageBackgroundImages.home ? `url("${pageBackgroundImages.home}")` : "none"
    );
    root.style.setProperty(
      "--capsule-page-gallery-image",
      pageBackgroundImages.gallery ? `url("${pageBackgroundImages.gallery}")` : "none"
    );
    root.style.setProperty(
      "--capsule-page-timeline-image",
      pageBackgroundImages.timeline ? `url("${pageBackgroundImages.timeline}")` : "none"
    );
    root.style.setProperty(
      "--capsule-page-add-image",
      pageBackgroundImages.add ? `url("${pageBackgroundImages.add}")` : "none"
    );
    root.style.setProperty(
      "--capsule-page-settings-image",
      pageBackgroundImages.settings ? `url("${pageBackgroundImages.settings}")` : "none"
    );

    const pageOpacityHome = Math.min(Math.max(pageBackgroundOpacities.home ?? opacity, 0), 1);
    const pageOpacityGallery = Math.min(Math.max(pageBackgroundOpacities.gallery ?? opacity, 0), 1);
    const pageOpacityTimeline = Math.min(Math.max(pageBackgroundOpacities.timeline ?? opacity, 0), 1);
    const pageOpacityAdd = Math.min(Math.max(pageBackgroundOpacities.add ?? opacity, 0), 1);
    const pageOpacitySettings = Math.min(Math.max(pageBackgroundOpacities.settings ?? opacity, 0), 1);

    root.style.setProperty("--capsule-page-home-opacity", `${pageOpacityHome}`);
    root.style.setProperty("--capsule-page-gallery-opacity", `${pageOpacityGallery}`);
    root.style.setProperty("--capsule-page-timeline-opacity", `${pageOpacityTimeline}`);
    root.style.setProperty("--capsule-page-add-opacity", `${pageOpacityAdd}`);
    root.style.setProperty("--capsule-page-settings-opacity", `${pageOpacitySettings}`);

    root.style.setProperty("--capsule-page-home-tint", hexToRgba(pageBackgrounds.home ?? resolvedBackgroundColor, pageOpacityHome));
    root.style.setProperty("--capsule-page-gallery-tint", hexToRgba(pageBackgrounds.gallery ?? resolvedBackgroundColor, pageOpacityGallery));
    root.style.setProperty("--capsule-page-timeline-tint", hexToRgba(pageBackgrounds.timeline ?? resolvedBackgroundColor, pageOpacityTimeline));
    root.style.setProperty("--capsule-page-add-tint", hexToRgba(pageBackgrounds.add ?? resolvedBackgroundColor, pageOpacityAdd));
    root.style.setProperty("--capsule-page-settings-tint", hexToRgba(pageBackgrounds.settings ?? resolvedBackgroundColor, pageOpacitySettings));

    const surfaceHome = pageSurfaceColors.home ?? pageBackgrounds.home ?? resolvedBackgroundColor;
    const surfaceGallery = pageSurfaceColors.gallery ?? pageBackgrounds.gallery ?? resolvedBackgroundColor;
    const surfaceTimeline = pageSurfaceColors.timeline ?? pageBackgrounds.timeline ?? resolvedBackgroundColor;
    const surfaceAdd = pageSurfaceColors.add ?? pageBackgrounds.add ?? resolvedBackgroundColor;
    const surfaceSettings = pageSurfaceColors.settings ?? pageBackgrounds.settings ?? resolvedBackgroundColor;

    const surfaceOpacityHome = Math.min(Math.max(pageSurfaceOpacities.home ?? 0.55, 0.08), 1);
    const surfaceOpacityGallery = Math.min(Math.max(pageSurfaceOpacities.gallery ?? 0.55, 0.08), 1);
    const surfaceOpacityTimeline = Math.min(Math.max(pageSurfaceOpacities.timeline ?? 0.55, 0.08), 1);
    const surfaceOpacityAdd = Math.min(Math.max(pageSurfaceOpacities.add ?? 0.55, 0.08), 1);
    const surfaceOpacitySettings = Math.min(Math.max(pageSurfaceOpacities.settings ?? 0.55, 0.08), 1);

    root.style.setProperty("--capsule-page-home-surface", surfaceHome);
    root.style.setProperty("--capsule-page-gallery-surface", surfaceGallery);
    root.style.setProperty("--capsule-page-timeline-surface", surfaceTimeline);
    root.style.setProperty("--capsule-page-add-surface", surfaceAdd);
    root.style.setProperty("--capsule-page-settings-surface", surfaceSettings);

    root.style.setProperty("--capsule-page-home-surface-opacity", `${surfaceOpacityHome}`);
    root.style.setProperty("--capsule-page-gallery-surface-opacity", `${surfaceOpacityGallery}`);
    root.style.setProperty("--capsule-page-timeline-surface-opacity", `${surfaceOpacityTimeline}`);
    root.style.setProperty("--capsule-page-add-surface-opacity", `${surfaceOpacityAdd}`);
    root.style.setProperty("--capsule-page-settings-surface-opacity", `${surfaceOpacitySettings}`);

    root.style.setProperty("--capsule-page-home-surface-tint", hexToRgba(surfaceHome, surfaceOpacityHome));
    root.style.setProperty("--capsule-page-gallery-surface-tint", hexToRgba(surfaceGallery, surfaceOpacityGallery));
    root.style.setProperty("--capsule-page-timeline-surface-tint", hexToRgba(surfaceTimeline, surfaceOpacityTimeline));
    root.style.setProperty("--capsule-page-add-surface-tint", hexToRgba(surfaceAdd, surfaceOpacityAdd));
    root.style.setProperty("--capsule-page-settings-surface-tint", hexToRgba(surfaceSettings, surfaceOpacitySettings));

    const clampBrightness = (value: number | undefined) => `${Math.min(Math.max(value ?? 1, 0.5), 1.5)}`;
    root.style.setProperty("--capsule-page-home-brightness", clampBrightness(pageBrightnesses.home));
    root.style.setProperty("--capsule-page-gallery-brightness", clampBrightness(pageBrightnesses.gallery));
    root.style.setProperty("--capsule-page-timeline-brightness", clampBrightness(pageBrightnesses.timeline));
    root.style.setProperty("--capsule-page-add-brightness", clampBrightness(pageBrightnesses.add));
    root.style.setProperty("--capsule-page-settings-brightness", clampBrightness(pageBrightnesses.settings));

    if (isFontFamily(fontFamily)) {
      const stack = FONT_FAMILY_STACKS[fontFamily];
      root.style.setProperty("--capsule-font-display", stack);
      root.style.setProperty("--font-display", stack);
      root.style.setProperty("--font-body", "'Nunito', sans-serif");
    }
    if (fontScale === "compact") root.style.fontSize = "15px";
    else if (fontScale === "large") root.style.fontSize = "17.5px";
    else root.style.removeProperty("font-size");

    root.style.setProperty("--capsule-page-home-navbar", pageNavbarColors.home ?? resolvedNavbarColor);
    root.style.setProperty("--capsule-page-gallery-navbar", pageNavbarColors.gallery ?? resolvedNavbarColor);
    root.style.setProperty("--capsule-page-timeline-navbar", pageNavbarColors.timeline ?? resolvedNavbarColor);
    root.style.setProperty("--capsule-page-add-navbar", pageNavbarColors.add ?? resolvedNavbarColor);
    root.style.setProperty("--capsule-page-settings-navbar", pageNavbarColors.settings ?? resolvedNavbarColor);
  }, [
    mood,
    activeCapsule?.custom_background_color,
    activeCapsule?.custom_background_opacity,
    activeCapsule?.custom_highlight_color,
    activeCapsule?.custom_font_family,
    activeCapsule?.custom_font_scale,
    activeCapsule?.custom_page_background_brightness,
    activeCapsule?.custom_navbar_color,
    activeCapsule?.custom_navbar_text_color,
    activeCapsule?.custom_page_background_opacities,
    activeCapsule?.custom_page_backgrounds,
    activeCapsule?.custom_page_background_images,
    activeCapsule?.custom_page_surface_colors,
    activeCapsule?.custom_page_surface_opacities,
    activeCapsule?.custom_page_navbar_colors,
    activeCapsule?.custom_page_text_colors,
    activeCapsule?.custom_text_color,
  ]);

  return (
    <MoodContext.Provider value={{ mood, setMood }}>
      {children}
    </MoodContext.Provider>
  );
}
