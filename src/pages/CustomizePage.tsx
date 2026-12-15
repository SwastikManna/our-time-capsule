import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  ImagePlus,
  Palette,
  RefreshCcw,
  Save,
  Settings2,
  Sparkles,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/hooks/useAuth";
import { type MoodTheme, useMood } from "@/hooks/useMood";
import { supabase } from "@/integrations/supabase/client";
import heroBg from "@/assets/hero-bg.jpg";
import groupHeroBg from "@/assets/group-hero.jpg";
import "./CustomizePage.css";

type EditablePage = "home" | "timeline" | "gallery" | "add" | "settings";
type PageColorMap = Record<EditablePage, string>;
type PageImageMap = Record<EditablePage, string>;
type PageOpacityMap = Record<EditablePage, number>;
type PageSurfaceMap = Record<EditablePage, string>;
type PageSurfaceOpacityMap = Record<EditablePage, number>;

type SavedThemeSet = {
  name: string;
  createdAt: string;
  navbarColor?: string;
  pageNavbarColors: PageColorMap;
  pageNavbarTextColors?: PageColorMap;
  pageBackgrounds: PageColorMap;
  pageTextColors: PageColorMap;
  pageBackgroundImages: PageImageMap;
  pageBackgroundImagePaths?: PageImageMap;
  backgroundOpacity?: number;
  pageBackgroundOpacities: PageOpacityMap;
  pageSurfaceColors?: PageSurfaceMap;
  pageSurfaceOpacities?: PageSurfaceOpacityMap;
  heroTitleColor: string;
  heroBrightness: number;
  heroImageOpacity: number;
  heroMistOpacity?: number;
  highlightColor?: string;
};

type StudioTab = "page" | "theme" | "typography" | "advanced";

const studioTabs: Array<{ id: StudioTab; label: string; hint: string; icon: typeof ImageIcon }> = [
  { id: "page", label: "Page", hint: "Customize your page", icon: ImageIcon },
  { id: "theme", label: "Theme", hint: "Change the theme", icon: Palette },
  { id: "typography", label: "Typography", hint: "Adjust the fonts", icon: Type },
  { id: "advanced", label: "Advanced", hint: "Fine-tune settings", icon: Settings2 },
];

const pageOptions: Array<{ id: EditablePage; label: string; hint: string }> = [
  { id: "home", label: "Home", hint: "Hero and first impression" },
  { id: "timeline", label: "Timeline", hint: "Story flow" },
  { id: "add", label: "Add Memory", hint: "Form and readability" },
  { id: "settings", label: "Settings", hint: "Control center" },
];

function getThemeDefaults(mood: MoodTheme, capsuleType: "couple" | "group") {
  if (mood === "azure-skies") {
    return { navbar: "#63b6ff", navbarText: "#f7fcff", background: "#b8e1ff", text: "#13283f", heroTitle: "#ffffff", heroMist: 0.16, highlight: "#4da6ff" };
  }

  if (mood === "golden-memories") {
    return { navbar: "#e0a42d", navbarText: "#fff8ec", background: "#f5c164", text: "#2f2213", heroTitle: "#fff9ec", heroMist: 0.16, highlight: "#e0a42d" };
  }

  if (mood === "night-nostalgia") {
    return { navbar: "#2f2d53", navbarText: "#e7e5ff", background: "#1c1931", text: "#d6d0f2", heroTitle: "#efeaff", heroMist: 0.2, highlight: "#8c84ff" };
  }

  if (mood === "crimson-velvet") {
    return { navbar: "#7a2133", navbarText: "#f8dfe6", background: "#3f101d", text: "#f4d6df", heroTitle: "#f4d6df", heroMist: 0.2, highlight: "#e63c67" };
  }

  if (mood === "custom") {
    return capsuleType === "group"
      ? { navbar: "#63b6ff", navbarText: "#f7fcff", background: "#b8e1ff", text: "#13283f", heroTitle: "#ffffff", heroMist: 0.16, highlight: "#4da6ff" }
      : { navbar: "#da4f8e", navbarText: "#fff1f7", background: "#f7b1cf", text: "#2b1720", heroTitle: "#ffffff", heroMist: 0.16, highlight: "#ec4899" };
  }

  return { navbar: "#da4f8e", navbarText: "#fff1f7", background: "#f7b1cf", text: "#2b1720", heroTitle: "#ffffff", heroMist: 0.16, highlight: "#ec4899" };
}

function createUploadId() {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getHexLuminance(hex: string) {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return 0.5;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isPageColorMap(value: unknown): value is PageColorMap {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.home === "string" &&
    typeof obj.timeline === "string" &&
    typeof obj.gallery === "string" &&
    typeof obj.add === "string" &&
    typeof obj.settings === "string"
  );
}

function createEmptyPageImageMap(): PageImageMap {
  return { home: "", timeline: "", gallery: "", add: "", settings: "" };
}

function createUniformPageColorMap(value: string): PageColorMap {
  return { home: value, timeline: value, gallery: value, add: value, settings: value };
}

function createUniformPageOpacityMap(value: number): PageOpacityMap {
  return { home: value, timeline: value, gallery: value, add: value, settings: value };
}

function clonePageColorMap(map: PageColorMap): PageColorMap {
  return { ...map };
}

function clonePageImageMap(map: PageImageMap): PageImageMap {
  return { ...map };
}

function clonePageOpacityMap(map: PageOpacityMap): PageOpacityMap {
  return { ...map };
}

function readLoosePageMap(value: unknown): Partial<PageImageMap> {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  const result: Partial<PageImageMap> = {};
  for (const key of ["home", "timeline", "gallery", "add", "settings"] as const) {
    if (typeof obj[key] === "string") result[key] = obj[key] as string;
  }
  return result;
}

function isPageOpacityMap(value: unknown): value is PageOpacityMap {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.home === "number" &&
    typeof obj.timeline === "number" &&
    typeof obj.gallery === "number" &&
    typeof obj.add === "number" &&
    typeof obj.settings === "number"
  );
}

function readThemeSets(value: unknown): SavedThemeSet[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is SavedThemeSet => {
    if (!item || typeof item !== "object") return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.name === "string" &&
      typeof row.heroTitleColor === "string" &&
      typeof row.heroBrightness === "number" &&
      typeof row.heroImageOpacity === "number" &&
      isPageColorMap(row.pageBackgrounds) &&
      isPageColorMap(row.pageTextColors) &&
      isPageColorMap(row.pageBackgroundImages) &&
      (row.pageSurfaceColors === undefined || isPageColorMap(row.pageSurfaceColors)) &&
      (row.pageSurfaceOpacities === undefined || isPageOpacityMap(row.pageSurfaceOpacities)) &&
      (row.pageBackgroundImagePaths === undefined || isPageColorMap(row.pageBackgroundImagePaths)) &&
      (row.pageNavbarColors === undefined || isPageColorMap(row.pageNavbarColors)) &&
      (row.pageNavbarTextColors === undefined || isPageColorMap(row.pageNavbarTextColors)) &&
      (row.pageBackgroundOpacities === undefined || isPageOpacityMap(row.pageBackgroundOpacities))
    );
  });
}

export default function CustomizePage() {
  const { activeCapsule, isCapsuleAdmin, refreshCapsules } = useAuth();
  const { mood, setMood } = useMood();
  const navigate = useNavigate();

  if (!activeCapsule) return null;

  const lastPrebuiltMoodRaw =
    typeof window !== "undefined" ? localStorage.getItem("timecapsule-last-prebuilt-mood") : null;
  const lastPrebuiltMood =
    lastPrebuiltMoodRaw &&
    ["soft-love", "azure-skies", "golden-memories", "night-nostalgia", "crimson-velvet"].includes(lastPrebuiltMoodRaw)
      ? (lastPrebuiltMoodRaw as MoodTheme)
      : null;
  const baselineMood =
    mood === "custom"
      ? lastPrebuiltMood ?? (activeCapsule.type === "group" ? "azure-skies" : "soft-love")
      : mood;
  const themeDefaults = getThemeDefaults(baselineMood, activeCapsule.type);
  const defaultHeroImage = activeCapsule.type === "group" ? groupHeroBg : heroBg;
  const isEditingSavedCustom = mood === "custom";
  const fallbackBg = isEditingSavedCustom
    ? activeCapsule.custom_background_color ?? themeDefaults.background
    : themeDefaults.background;
  const fallbackText = isEditingSavedCustom
    ? activeCapsule.custom_text_color ?? themeDefaults.text
    : themeDefaults.text;
  const fallbackNavbar = isEditingSavedCustom
    ? activeCapsule.custom_navbar_color ?? themeDefaults.navbar
    : themeDefaults.navbar;
  const fallbackNavbarText = isEditingSavedCustom
    ? activeCapsule.custom_navbar_text_color ?? themeDefaults.navbarText
    : themeDefaults.navbarText;
  const fallbackOpacity = isEditingSavedCustom
    ? activeCapsule.custom_background_opacity ?? 0.68
    : 0.68;
  const looseImageUrls = isEditingSavedCustom
    ? readLoosePageMap(activeCapsule.custom_page_background_images)
    : {};
  const looseImagePaths = isEditingSavedCustom
    ? readLoosePageMap(activeCapsule.custom_page_background_image_paths)
    : {};

  const [selectedPage, setSelectedPage] = useState<EditablePage>("home");
  const [tab, setTab] = useState<StudioTab>("page");
  const [pageNavbarColors, setPageNavbarColors] = useState<PageColorMap>(
    isEditingSavedCustom && isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors
      : createUniformPageColorMap(fallbackNavbar)
  );
  const [pageNavbarTextColors, setPageNavbarTextColors] = useState<PageColorMap>(
    isEditingSavedCustom && isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors
      : createUniformPageColorMap(fallbackNavbarText)
  );
  const [pageBackgrounds, setPageBackgrounds] = useState<PageColorMap>(
    isEditingSavedCustom && isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds
      : createUniformPageColorMap(fallbackBg)
  );
  const [pageSurfaceColors, setPageSurfaceColors] = useState<PageSurfaceMap>(
    isEditingSavedCustom && isPageColorMap(activeCapsule.custom_page_surface_colors)
      ? activeCapsule.custom_page_surface_colors
      : createUniformPageColorMap(fallbackBg)
  );
  const [pageTextColors, setPageTextColors] = useState<PageColorMap>(
    isEditingSavedCustom && isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors
      : createUniformPageColorMap(fallbackText)
  );
  const [pageImageUrls, setPageImageUrls] = useState<PageImageMap>({
    home: looseImageUrls.home ?? "",
    timeline: looseImageUrls.timeline ?? "",
    gallery: looseImageUrls.gallery ?? "",
    add: looseImageUrls.add ?? "",
    settings: looseImageUrls.settings ?? "",
  });
  const [pageImagePaths, setPageImagePaths] = useState<PageImageMap>({
    home: looseImagePaths.home ?? "",
    timeline: looseImagePaths.timeline ?? "",
    gallery: looseImagePaths.gallery ?? "",
    add: looseImagePaths.add ?? "",
    settings: looseImagePaths.settings ?? "",
  });
  const [pageImageFiles, setPageImageFiles] = useState<Partial<Record<EditablePage, File>>>({});
  const [pageBackgroundOpacities, setPageBackgroundOpacities] = useState<PageOpacityMap>(
    isEditingSavedCustom && isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities
      : createUniformPageOpacityMap(fallbackOpacity)
  );
  const [pageSurfaceOpacities, setPageSurfaceOpacities] = useState<PageSurfaceOpacityMap>(
    isEditingSavedCustom && isPageOpacityMap(activeCapsule.custom_page_surface_opacities)
      ? activeCapsule.custom_page_surface_opacities
      : createUniformPageOpacityMap(0.55)
  );
  const [heroTitleColor, setHeroTitleColor] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_title_color ?? themeDefaults.heroTitle : themeDefaults.heroTitle
  );
  const [heroBrightness, setHeroBrightness] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_brightness ?? 1 : 1
  );
  const [heroImageOpacity, setHeroImageOpacity] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_overlay_opacity ?? 0.62 : 0.62
  );
  const [heroMistOpacity, setHeroMistOpacity] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_mist_opacity ?? themeDefaults.heroMist : themeDefaults.heroMist
  );
  const [highlightColor, setHighlightColor] = useState(
    isEditingSavedCustom ? activeCapsule.custom_highlight_color ?? themeDefaults.highlight : themeDefaults.highlight
  );
  const [isSaving, setIsSaving] = useState(false);
  const [themeName, setThemeName] = useState("");
  const [savedThemes, setSavedThemes] = useState<SavedThemeSet[]>(
    readThemeSets(activeCapsule.custom_themes)
  );
  const [selectedThemeName, setSelectedThemeName] = useState(
    activeCapsule.active_custom_theme_name ?? "__none__"
  );
  const hasSyncedSelectedThemeOnLoad = useRef(false);

  const pageFileInputRef = useRef<HTMLInputElement>(null);

  const pageTint = useMemo(
    () =>
      hexToRgba(
        pageBackgrounds[selectedPage],
        Math.min(Math.max(pageBackgroundOpacities[selectedPage] ?? fallbackOpacity, 0), 1)
      ),
    [fallbackOpacity, pageBackgroundOpacities, pageBackgrounds, selectedPage]
  );
  const chromeNavbarColor = fallbackNavbar;
  const chromeNavbarTextColor = fallbackNavbarText;
  const chromeBackgroundColor = fallbackBg;
  const chromeBackgroundOpacity = fallbackOpacity;
  const studioTint = useMemo(
    () => hexToRgba(chromeBackgroundColor, Math.min(Math.max(chromeBackgroundOpacity * 0.42, 0.2), 0.46)),
    [chromeBackgroundColor, chromeBackgroundOpacity]
  );
  const studioCardTint = useMemo(
    () => hexToRgba(chromeBackgroundColor, Math.min(Math.max(chromeBackgroundOpacity * 0.54, 0.28), 0.58)),
    [chromeBackgroundColor, chromeBackgroundOpacity]
  );
  const uiPanelTint = useMemo(
    () => studioTint,
    [studioTint]
  );
  const uiCardTint = useMemo(
    () => studioCardTint,
    [studioCardTint]
  );
  const previewPanelTint = useMemo(
    () =>
      hexToRgba(
        pageSurfaceColors[selectedPage],
        Math.min(Math.max(pageSurfaceOpacities[selectedPage] ?? 0.55, 0.08), 1)
      ),
    [pageSurfaceColors, pageSurfaceOpacities, selectedPage]
  );
  const isUiDark = useMemo(
    () => getHexLuminance(chromeBackgroundColor) < 0.45,
    [chromeBackgroundColor]
  );
  const uiTextPrimary = isUiDark ? "rgba(255, 244, 248, 0.96)" : "rgba(44, 20, 31, 0.96)";
  const uiTextMuted = isUiDark ? "rgba(255, 226, 236, 0.82)" : "rgba(74, 40, 56, 0.82)";
  const uiControlBg = isUiDark ? "rgba(40, 18, 28, 0.88)" : "rgba(255, 247, 251, 0.96)";
  const uiControlBorder = isUiDark ? "rgba(255, 176, 204, 0.45)" : "rgba(140, 66, 96, 0.35)";
  const uiControlText = isUiDark ? "rgba(255, 244, 248, 0.98)" : "rgba(43, 23, 32, 0.98)";

  const heroOverlay = useMemo(
    () =>
      `linear-gradient(to top, rgba(10,10,18,${Math.min(heroImageOpacity + 0.18, 1)}), rgba(10,10,18,${Math.max(
        heroImageOpacity - 0.06,
        0
      )}), rgba(10,10,18,${Math.max(heroImageOpacity - 0.3, 0)}))`,
    [heroImageOpacity]
  );

  const onPickPageImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPageImageFiles((prev) => ({ ...prev, [selectedPage]: file }));
    setPageImageUrls((prev) => ({ ...prev, [selectedPage]: URL.createObjectURL(file) }));
  };

  const clearSelectedPageImage = () => {
    setPageImageUrls((prev) => ({ ...prev, [selectedPage]: "" }));
    setPageImageFiles((prev) => {
      const next = { ...prev };
      delete next[selectedPage];
      return next;
    });
  };

  const createCurrentThemeSnapshot = (name: string): SavedThemeSet => ({
    name,
    createdAt: new Date().toISOString(),
    navbarColor: pageNavbarColors.home,
    pageNavbarColors: clonePageColorMap(pageNavbarColors),
    pageNavbarTextColors: clonePageColorMap(pageNavbarTextColors),
    pageBackgrounds: clonePageColorMap(pageBackgrounds),
    pageSurfaceColors: clonePageColorMap(pageSurfaceColors),
    pageTextColors: clonePageColorMap(pageTextColors),
    pageBackgroundImages: clonePageImageMap(pageImageUrls),
    pageBackgroundImagePaths: clonePageImageMap(pageImagePaths),
    backgroundOpacity: pageBackgroundOpacities.home,
    pageBackgroundOpacities: clonePageOpacityMap(pageBackgroundOpacities),
    pageSurfaceOpacities: clonePageOpacityMap(pageSurfaceOpacities),
    heroTitleColor,
    heroBrightness,
    heroImageOpacity,
    heroMistOpacity,
    highlightColor,
  });

  const normalizeThemeSet = (theme: SavedThemeSet): SavedThemeSet => ({
    ...theme,
    pageNavbarColors: isPageColorMap(theme.pageNavbarColors)
      ? clonePageColorMap(theme.pageNavbarColors)
      : createUniformPageColorMap(theme.navbarColor ?? fallbackNavbar),
    pageNavbarTextColors: isPageColorMap(theme.pageNavbarTextColors)
      ? clonePageColorMap(theme.pageNavbarTextColors)
      : createUniformPageColorMap(fallbackNavbarText),
    pageBackgrounds: isPageColorMap(theme.pageBackgrounds)
      ? clonePageColorMap(theme.pageBackgrounds)
      : createUniformPageColorMap(fallbackBg),
    pageSurfaceColors: isPageColorMap(theme.pageSurfaceColors)
      ? clonePageColorMap(theme.pageSurfaceColors)
      : createUniformPageColorMap(fallbackBg),
    pageTextColors: isPageColorMap(theme.pageTextColors)
      ? clonePageColorMap(theme.pageTextColors)
      : createUniformPageColorMap(fallbackText),
    pageBackgroundImages: isPageColorMap(theme.pageBackgroundImages)
      ? clonePageImageMap(theme.pageBackgroundImages)
      : createEmptyPageImageMap(),
    pageBackgroundImagePaths: isPageColorMap(theme.pageBackgroundImagePaths)
      ? clonePageImageMap(theme.pageBackgroundImagePaths)
      : createEmptyPageImageMap(),
    pageBackgroundOpacities: isPageOpacityMap(theme.pageBackgroundOpacities)
      ? clonePageOpacityMap(theme.pageBackgroundOpacities)
      : createUniformPageOpacityMap(theme.backgroundOpacity ?? fallbackOpacity),
    pageSurfaceOpacities: isPageOpacityMap(theme.pageSurfaceOpacities)
      ? clonePageOpacityMap(theme.pageSurfaceOpacities)
      : createUniformPageOpacityMap(0.55),
    heroMistOpacity: theme.heroMistOpacity ?? themeDefaults.heroMist,
    highlightColor: theme.highlightColor ?? themeDefaults.highlight,
  });

  const applyNormalizedThemeToState = (normalized: SavedThemeSet, showToast: boolean) => {
    setPageNavbarColors(clonePageColorMap(normalized.pageNavbarColors));
    setPageNavbarTextColors(clonePageColorMap(normalized.pageNavbarTextColors ?? createUniformPageColorMap(fallbackNavbarText)));
    setPageBackgrounds(clonePageColorMap(normalized.pageBackgrounds));
    setPageSurfaceColors(clonePageColorMap(normalized.pageSurfaceColors ?? createUniformPageColorMap(fallbackBg)));
    setPageTextColors(clonePageColorMap(normalized.pageTextColors));
    setPageImageUrls(clonePageImageMap(normalized.pageBackgroundImages));
    setPageImagePaths(clonePageImageMap(normalized.pageBackgroundImagePaths ?? createEmptyPageImageMap()));
    setPageImageFiles({});
    setPageBackgroundOpacities(clonePageOpacityMap(normalized.pageBackgroundOpacities));
    setPageSurfaceOpacities(clonePageOpacityMap(normalized.pageSurfaceOpacities ?? createUniformPageOpacityMap(0.55)));
    setHeroTitleColor(normalized.heroTitleColor);
    setHeroBrightness(normalized.heroBrightness);
    setHeroImageOpacity(normalized.heroImageOpacity);
    setHeroMistOpacity(normalized.heroMistOpacity ?? themeDefaults.heroMist);
    setHighlightColor(normalized.highlightColor ?? themeDefaults.highlight);
    setSelectedThemeName(normalized.name);
    if (showToast) toast.success(`Applied "${normalized.name}" preview`);
  };

  const applyThemeSet = (name: string) => {
    if (name === "__none__") {
      setSelectedThemeName("__none__");
      return;
    }
    const found = savedThemes.find((theme) => theme.name === name);
    if (!found) return;
    const normalized = normalizeThemeSet(found);
    applyNormalizedThemeToState(normalized, true);
  };

  useEffect(() => {
    if (hasSyncedSelectedThemeOnLoad.current) return;
    hasSyncedSelectedThemeOnLoad.current = true;

    if (selectedThemeName === "__none__") return;
    const found = savedThemes.find((theme) => theme.name === selectedThemeName);
    if (!found) return;
    const normalized = normalizeThemeSet(found);
    applyNormalizedThemeToState(normalized, false);
  }, [selectedThemeName, savedThemes]);

  const saveThemeSet = async () => {
    const trimmed = themeName.trim();
    if (!trimmed) {
      toast.error("Add a theme name first");
      return;
    }
    if (Object.keys(pageImageFiles).length > 0) {
      toast.error("Apply image uploads first, then save a theme set.");
      return;
    }
    const nextTheme = createCurrentThemeSnapshot(trimmed);
    const filtered = savedThemes.filter((theme) => theme.name !== trimmed).map(normalizeThemeSet);
    const nextThemes = [normalizeThemeSet(nextTheme), ...filtered].slice(0, 20);
    try {
      const { error } = await supabase
        .from("capsules")
        .update({
          custom_themes: nextThemes,
          active_custom_theme_name: trimmed,
        })
        .eq("id", activeCapsule.id);
      if (error) throw error;
      setSavedThemes(nextThemes);
      setSelectedThemeName(trimmed);
      setThemeName("");
      await refreshCapsules();
      toast.success(`Saved theme set "${trimmed}"`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not persist theme set");
    }
  };

  const resetDefaults = () => {
    setPageNavbarColors(createUniformPageColorMap(themeDefaults.navbar));
    setPageBackgrounds(createUniformPageColorMap(themeDefaults.background));
    setPageSurfaceColors(createUniformPageColorMap(themeDefaults.background));
    setPageTextColors(createUniformPageColorMap(themeDefaults.text));
    setPageNavbarTextColors(createUniformPageColorMap(themeDefaults.navbarText));
    setPageImageUrls(createEmptyPageImageMap());
    setPageImagePaths(createEmptyPageImageMap());
    setPageImageFiles({});
    setPageBackgroundOpacities(createUniformPageOpacityMap(0.68));
    setPageSurfaceOpacities(createUniformPageOpacityMap(0.55));
    setHeroTitleColor(themeDefaults.heroTitle);
    setHeroBrightness(1);
    setHeroImageOpacity(0.62);
    setHeroMistOpacity(themeDefaults.heroMist);
    setHighlightColor(themeDefaults.highlight);
    setSelectedThemeName("__none__");
    toast.success("Preview reset to defaults");
  };

  const saveCustomization = async () => {
    if (!isCapsuleAdmin) return;
    setIsSaving(true);
    try {
      const patch = {
        custom_navbar_color: pageNavbarColors.home,
        custom_navbar_text_color: pageNavbarTextColors.home,
        custom_background_color: pageBackgrounds.home,
        custom_text_color: pageTextColors.home,
        custom_background_opacity: Math.min(Math.max(pageBackgroundOpacities.home, 0), 1),
        custom_hero_title_color: heroTitleColor,
        custom_hero_brightness: Math.min(Math.max(heroBrightness, 0.4), 1.8),
        custom_hero_overlay_opacity: Math.min(Math.max(heroImageOpacity, 0), 1),
        custom_hero_mist_opacity: Math.min(Math.max(heroMistOpacity, 0), 1),
        custom_highlight_color: highlightColor,
        custom_page_navbar_colors: clonePageColorMap(pageNavbarColors),
        custom_page_navbar_text_colors: clonePageColorMap(pageNavbarTextColors),
        custom_page_backgrounds: clonePageColorMap(pageBackgrounds),
        custom_page_background_opacities: clonePageOpacityMap(pageBackgroundOpacities),
        custom_page_surface_colors: clonePageColorMap(pageSurfaceColors),
        custom_page_surface_opacities: clonePageOpacityMap(pageSurfaceOpacities),
        custom_page_text_colors: clonePageColorMap(pageTextColors),
        custom_page_background_images: clonePageImageMap(pageImageUrls),
        custom_page_background_image_paths: clonePageImageMap(pageImagePaths),
        custom_themes: savedThemes.map(normalizeThemeSet),
        active_custom_theme_name: selectedThemeName === "__none__" ? null : selectedThemeName,
        hero_image_path: activeCapsule.hero_image_path,
        hero_image_url: activeCapsule.hero_image_url,
      };

      for (const page of ["home", "timeline", "gallery", "add", "settings"] as EditablePage[]) {
        const file = pageImageFiles[page];
        const oldPath = patch.custom_page_background_image_paths[page];
        if (file) {
          const extension = file.name.split(".").pop() || "jpg";
          const newPath = `capsule-page-bg/${activeCapsule.id}/${page}/${createUploadId()}.${extension}`;
          const { error: uploadError } = await supabase.storage
            .from("event-images")
            .upload(newPath, file, { upsert: true });
          if (uploadError) throw uploadError;
          if (oldPath) {
            await supabase.storage.from("event-images").remove([oldPath]);
          }
          const { data } = supabase.storage.from("event-images").getPublicUrl(newPath);
          patch.custom_page_background_images[page] = data.publicUrl;
          patch.custom_page_background_image_paths[page] = newPath;
          continue;
        }
        if (!patch.custom_page_background_images[page] && oldPath) {
          await supabase.storage.from("event-images").remove([oldPath]);
          patch.custom_page_background_image_paths[page] = "";
        }
      }

      const snapshotForSelectedTheme: SavedThemeSet = normalizeThemeSet({
        ...createCurrentThemeSnapshot(selectedThemeName === "__none__" ? "" : selectedThemeName),
        pageBackgroundImages: clonePageImageMap(patch.custom_page_background_images),
        pageBackgroundImagePaths: clonePageImageMap(patch.custom_page_background_image_paths),
      });
      const normalizedThemes =
        selectedThemeName === "__none__"
          ? savedThemes.map(normalizeThemeSet)
          : [
              snapshotForSelectedTheme,
              ...savedThemes
                .filter((theme) => theme.name !== selectedThemeName)
                .map(normalizeThemeSet),
            ].slice(0, 20);
      patch.custom_themes = normalizedThemes;

      const { error } = await supabase.from("capsules").update(patch).eq("id", activeCapsule.id);
      if (error) throw error;
      setSavedThemes(normalizedThemes);
      setPageImageUrls({ ...patch.custom_page_background_images });
      setPageImagePaths({ ...patch.custom_page_background_image_paths });
      setPageImageFiles({});
      await refreshCapsules();
      setMood("custom");
      toast.success("Customization saved across your capsule");
      navigate(activeCapsule ? `/capsule/${activeCapsule.id}/home` : "/app/profile");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save customization");
    } finally {
      setIsSaving(false);
    }
  };

  const resetAndApplyDefaults = async () => {
    if (!isCapsuleAdmin) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("capsules")
        .update({
          custom_navbar_color: null,
          custom_background_color: null,
          custom_text_color: null,
          custom_background_opacity: null,
          custom_hero_title_color: null,
          custom_hero_brightness: null,
          custom_hero_overlay_opacity: null,
          custom_hero_mist_opacity: null,
          custom_highlight_color: null,
          custom_page_navbar_colors: null,
          custom_navbar_text_color: null,
          custom_page_navbar_text_colors: null,
          custom_page_backgrounds: null,
          custom_page_background_opacities: null,
          custom_page_surface_colors: null,
          custom_page_surface_opacities: null,
          custom_page_text_colors: null,
          custom_page_background_images: null,
          custom_page_background_image_paths: null,
          custom_themes: null,
          active_custom_theme_name: null,
        })
        .eq("id", activeCapsule.id);
      if (error) throw error;
      await refreshCapsules();
      toast.success("Capsule styling reset to default");
      navigate(activeCapsule ? `/capsule/${activeCapsule.id}/home` : "/app/profile");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reset capsule style");
    } finally {
      setIsSaving(false);
    }
  };

  const colorField = (label: string, value: string, onChange: (value: string) => void) => (
    <div className="otc-cz-field">
      <span className="otc-cz-label">{label}</span>
      <label className="otc-cz-color">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        <span>{value.toUpperCase()}</span>
      </label>
    </div>
  );

  const sliderField = (
    label: string,
    display: string,
    slider: { min: number; max: number; step: number; value: number; onChange: (value: number) => void }
  ) => (
    <div className="otc-cz-field">
      <span className="otc-cz-label">{label}</span>
      <div className="otc-cz-slider">
        <Slider
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={[slider.value]}
          onValueChange={(value) => slider.onChange(value[0] ?? slider.value)}
        />
        <span>{display}</span>
      </div>
    </div>
  );

  const pagePills = (
    <div className="otc-cz-pills">
      {pageOptions.map((page) => (
        <button
          key={page.id}
          type="button"
          className={selectedPage === page.id ? "is-active" : undefined}
          onClick={() => setSelectedPage(page.id)}
        >
          {page.label}
        </button>
      ))}
    </div>
  );

  const settingsPath = `/capsule/${activeCapsule.id}/settings`;

  return (
    <div className="otc-cz">
      <img src={activeCapsule.type === "group" ? groupHeroBg : "/capsule-hero.jpg"} alt="" className="otc-cz-bg" />
      <div className="otc-cz-shade" aria-hidden="true" />
      <div className="otc-cz-inner">
        <header className="otc-cz-head">
          <Sparkles className="otc-cz-head-star" />
          <div>
            <h1>Page-In-Page Customization</h1>
            <p>Make your capsule truly yours — personalize every detail, and fill it with love.</p>
          </div>
          <Link to={settingsPath} className="otc-cz-back">
            <ArrowLeft className="w-4 h-4" /> Back to Settings
          </Link>
        </header>

        <div className="otc-cz-grid">
          <aside className="otc-cz-tabs">
            {studioTabs.map(({ id, label, hint, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={tab === id ? "is-active" : undefined}
                onClick={() => setTab(id)}
              >
                <Icon className="otc-cz-tab-icon" strokeWidth={1.5} />
                <span>
                  <b>{label}</b>
                  <em>{hint}</em>
                </span>
              </button>
            ))}
          </aside>

          <main className="otc-cz-preview">
            <div className="otc-cz-preview-head">
              <span>
                <Sparkles className="w-4 h-4" /> Our Time Capsule
              </span>
              <em>{selectedPage === "home" ? "A heartfelt journey..." : `${pageOptions.find((p) => p.id === selectedPage)?.label} preview`}</em>
            </div>
            <div className="otc-cz-stage" style={{ background: chromeNavbarColor }}>
              {selectedPage === "home" ? (
                <div className="otc-cz-stage-fill">
                  <img
                    src={pageImageUrls.home || activeCapsule.hero_image_url || defaultHeroImage}
                    alt="Home hero preview"
                    className="otc-cz-stage-img"
                    style={{ filter: `brightness(${heroBrightness})` }}
                  />
                  <div className="otc-cz-stage-layer" style={{ background: heroOverlay }} />
                  <div
                    className="otc-cz-stage-layer"
                    style={{
                      background: "radial-gradient(ellipse at center, transparent 42%, rgba(10, 10, 18, 0.7) 100%)",
                      opacity: heroMistOpacity,
                    }}
                  />
                  <div className="otc-cz-stage-text">
                    <h2 style={{ color: heroTitleColor }}>Our Time Capsule</h2>
                    <p style={{ color: pageTextColors.home }}>Capture a moment, keep it forever.</p>
                    <span className="otc-cz-stage-btn" style={{ backgroundColor: highlightColor }}>
                      View Your Memories <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className="otc-cz-stage-page"
                  style={{
                    color: pageTextColors[selectedPage],
                    backgroundImage: pageImageUrls[selectedPage]
                      ? `linear-gradient(${pageTint}, ${pageTint}), url("${pageImageUrls[selectedPage]}")`
                      : undefined,
                    backgroundColor: pageBackgrounds[selectedPage],
                  }}
                >
                  <div
                    className="otc-cz-surface"
                    style={{ borderColor: `${pageNavbarColors[selectedPage]}88`, background: previewPanelTint }}
                  >
                    <p className="otc-cz-surface-title">{pageOptions.find((p) => p.id === selectedPage)?.label}</p>
                    <p>Focused preview for this page only.</p>
                  </div>
                  <div className="otc-cz-surface-row">
                    <div className="otc-cz-surface" style={{ borderColor: `${pageNavbarColors[selectedPage]}66`, background: previewPanelTint }}>
                      <Sparkles className="w-4 h-4 mb-2" />
                      Primary surface
                    </div>
                    <div className="otc-cz-surface" style={{ borderColor: `${pageNavbarColors[selectedPage]}66`, background: previewPanelTint }}>
                      <Palette className="w-4 h-4 mb-2" />
                      Secondary surface
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>

          <section className="otc-cz-props">
            <p className="otc-cz-props-title">
              <Sparkles className="w-4 h-4" /> Customization Properties
            </p>
            <div className="otc-cz-props-body">
              {tab !== "advanced" && !(tab === "theme") && pagePills}

              {tab === "page" && (
                <>
                  {colorField("Background Color", pageBackgrounds[selectedPage], (value) =>
                    setPageBackgrounds((prev) => ({ ...prev, [selectedPage]: value }))
                  )}
                  {sliderField(
                    "Background Opacity",
                    `${Math.round((pageBackgroundOpacities[selectedPage] ?? fallbackOpacity) * 100)}%`,
                    {
                      min: 0.15,
                      max: 1,
                      step: 0.01,
                      value: pageBackgroundOpacities[selectedPage] ?? fallbackOpacity,
                      onChange: (value) => setPageBackgroundOpacities((prev) => ({ ...prev, [selectedPage]: value })),
                    }
                  )}
                  {colorField("Box Surface Color", pageSurfaceColors[selectedPage], (value) =>
                    setPageSurfaceColors((prev) => ({ ...prev, [selectedPage]: value }))
                  )}
                  {sliderField(
                    "Box Surface Opacity",
                    `${Math.round((pageSurfaceOpacities[selectedPage] ?? 0.55) * 100)}%`,
                    {
                      min: 0.08,
                      max: 1,
                      step: 0.01,
                      value: pageSurfaceOpacities[selectedPage] ?? 0.55,
                      onChange: (value) => setPageSurfaceOpacities((prev) => ({ ...prev, [selectedPage]: value })),
                    }
                  )}
                  <div className="otc-cz-field">
                    <span className="otc-cz-label">Background Image</span>
                    <input ref={pageFileInputRef} type="file" accept="image/*" onChange={onPickPageImage} className="hidden" />
                    <div className="otc-cz-row">
                      <button type="button" className="otc-cz-ghost" onClick={() => pageFileInputRef.current?.click()} disabled={!isCapsuleAdmin}>
                        <ImagePlus className="w-4 h-4" /> Set Page Image
                      </button>
                      <button type="button" className="otc-cz-ghost" onClick={clearSelectedPageImage} disabled={!isCapsuleAdmin}>
                        Clear
                      </button>
                    </div>
                  </div>
                </>
              )}

              {tab === "theme" && (
                <>
                  <div className="otc-cz-field">
                    <span className="otc-cz-label">Saved Theme Sets</span>
                    <select
                      className="otc-cz-select"
                      value={selectedThemeName}
                      onChange={(e) => applyThemeSet(e.target.value)}
                    >
                      <option value="__none__">None</option>
                      {savedThemes.map((theme) => (
                        <option key={theme.name} value={theme.name}>
                          {theme.name}
                        </option>
                      ))}
                    </select>
                    <div className="otc-cz-row">
                      <input
                        className="otc-cz-text"
                        value={themeName}
                        onChange={(event) => setThemeName(event.target.value)}
                        placeholder="Name this set"
                      />
                      <button type="button" className="otc-cz-ghost" onClick={saveThemeSet}>
                        <Save className="w-4 h-4" /> Save
                      </button>
                    </div>
                  </div>
                  {colorField("Highlight / Button Color", highlightColor, setHighlightColor)}
                  {pagePills}
                  {colorField("Navbar Color", pageNavbarColors[selectedPage], (value) =>
                    setPageNavbarColors((prev) => ({ ...prev, [selectedPage]: value }))
                  )}
                  {colorField("Navbar Text Color", pageNavbarTextColors[selectedPage], (value) =>
                    setPageNavbarTextColors((prev) => ({ ...prev, [selectedPage]: value }))
                  )}
                </>
              )}

              {tab === "typography" && (
                <>
                  {colorField("Page Text Color", pageTextColors[selectedPage], (value) =>
                    setPageTextColors((prev) => ({ ...prev, [selectedPage]: value }))
                  )}
                  {selectedPage === "home" && colorField("Title Color", heroTitleColor, setHeroTitleColor)}
                </>
              )}

              {tab === "advanced" && (
                <>
                  {sliderField("Hero Image Brightness", `${heroBrightness.toFixed(2)}x`, {
                    min: 0.4,
                    max: 1.8,
                    step: 0.01,
                    value: heroBrightness,
                    onChange: setHeroBrightness,
                  })}
                  {sliderField("Hero Overlay Opacity", `${Math.round(heroImageOpacity * 100)}%`, {
                    min: 0,
                    max: 1,
                    step: 0.01,
                    value: heroImageOpacity,
                    onChange: setHeroImageOpacity,
                  })}
                  {sliderField("Hero Mist Strength", `${Math.round(heroMistOpacity * 100)}%`, {
                    min: 0,
                    max: 0.9,
                    step: 0.01,
                    value: heroMistOpacity,
                    onChange: setHeroMistOpacity,
                  })}
                  <div className="otc-cz-row otc-cz-resets">
                    <button type="button" className="otc-cz-ghost" onClick={resetDefaults}>
                      <RefreshCcw className="w-4 h-4" /> Reset Preview
                    </button>
                    <button
                      type="button"
                      className="otc-cz-ghost otc-cz-danger"
                      onClick={() => void resetAndApplyDefaults()}
                      disabled={!isCapsuleAdmin || isSaving}
                    >
                      <RefreshCcw className="w-4 h-4" /> Reset Everything
                    </button>
                  </div>
                </>
              )}

              {!isCapsuleAdmin && (
                <p className="otc-cz-note">Only the capsule owner or an admin can save customization changes.</p>
              )}
            </div>
          </section>
        </div>

        <button
          type="button"
          className="otc-cz-save"
          onClick={() => void saveCustomization()}
          disabled={!isCapsuleAdmin || isSaving}
        >
          <Sparkles className="w-4 h-4" />
          {isSaving ? "Saving..." : "Save Customization"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
