import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Copy,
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
import {
  GROUP_PRESET_THEME_BACKGROUNDS,
  PRESET_THEME_BACKGROUNDS,
} from "@/lib/presetThemeBackgrounds";
import LivePreview from "@/components/LivePreview";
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
  pageBackgroundBrightness?: PageOpacityMap;
  fontFamily?: string;
  fontScale?: string;
  heroTitleColor: string;
  heroBrightness: number;
  heroImageOpacity: number;
  heroMistOpacity?: number;
  highlightColor?: string;
  createdBy?: string;
};

const MAX_THEMES_PER_USER = 3;

type StudioTab = "page" | "typography" | "advanced";

const studioTabs: Array<{ id: StudioTab; label: string; hint: string; icon: typeof ImageIcon }> = [
  { id: "page", label: "Page & Theme", hint: "Background, colours & navbar", icon: Palette },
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
  if (mood === "twilight-reverie") {
    return { navbar: "#5b4a8a", navbarText: "#fff4e6", background: "#2e2450", text: "#f3e9ff", heroTitle: "#ffffff", heroMist: 0.18, highlight: "#f2a44e" };
  }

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
      (row.pageBackgroundBrightness === undefined || isPageOpacityMap(row.pageBackgroundBrightness)) &&
      (row.fontFamily === undefined || typeof row.fontFamily === "string") &&
      (row.fontScale === undefined || typeof row.fontScale === "string") &&
      (row.pageBackgroundImagePaths === undefined || isPageColorMap(row.pageBackgroundImagePaths)) &&
      (row.pageNavbarColors === undefined || isPageColorMap(row.pageNavbarColors)) &&
      (row.pageNavbarTextColors === undefined || isPageColorMap(row.pageNavbarTextColors)) &&
      (row.pageBackgroundOpacities === undefined || isPageOpacityMap(row.pageBackgroundOpacities))
    );
  });
}

export default function CustomizePage() {
  const { activeCapsule } = useAuth();
  // Keep the early return outside the component that owns all the hooks, so
  // the hook order never changes when the active capsule loads or changes.
  if (!activeCapsule) return null;
  return <CustomizePageContent key={activeCapsule.id} />;
}

function CustomizePageContent() {
  const { user, activeCapsule: currentCapsule, isCapsuleAdmin, refreshCapsules } = useAuth();
  const activeCapsule = currentCapsule!;
  const { mood, setMood } = useMood();
  const navigate = useNavigate();

  const lastPrebuiltMoodRaw =
    typeof window !== "undefined" ? localStorage.getItem("timecapsule-last-prebuilt-mood") : null;
  const lastPrebuiltMood =
    lastPrebuiltMoodRaw &&
    ["twilight-reverie", "soft-love", "azure-skies", "golden-memories", "night-nostalgia", "crimson-velvet"].includes(lastPrebuiltMoodRaw)
      ? (lastPrebuiltMoodRaw as MoodTheme)
      : null;
  const baselineMood =
    mood === "custom"
      ? lastPrebuiltMood ?? (activeCapsule.type === "group" ? "azure-skies" : "twilight-reverie")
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
  // Coming from a preset mood, its artwork is the correct starting background for
  // every page (home included), so the preview and editor show it instead of
  // always falling back to the Twilight Reverie artwork.
  const presetEditorImage = !isEditingSavedCustom
    ? activeCapsule.type === "group"
      ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
      : PRESET_THEME_BACKGROUNDS[mood]
    : undefined;

  const [selectedPage, setSelectedPage] = useState<EditablePage>("home");
  const [tab, setTab] = useState<StudioTab>("page");
  const [homeView, setHomeView] = useState<"cover" | "memories">("cover");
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
    home: looseImageUrls.home ?? presetEditorImage ?? "",
    timeline: looseImageUrls.timeline ?? presetEditorImage ?? "",
    gallery: looseImageUrls.gallery ?? presetEditorImage ?? "",
    add: looseImageUrls.add ?? presetEditorImage ?? "",
    settings: looseImageUrls.settings ?? presetEditorImage ?? "",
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
  const [pageBackgroundBrightness, setPageBackgroundBrightness] = useState<PageOpacityMap>(
    isEditingSavedCustom && isPageOpacityMap(activeCapsule.custom_page_background_brightness)
      ? activeCapsule.custom_page_background_brightness
      : createUniformPageOpacityMap(1)
  );
  const [fontFamily, setFontFamily] = useState(activeCapsule.custom_font_family ?? "serif");
  const [fontScale, setFontScale] = useState(activeCapsule.custom_font_scale ?? "default");
  const [heroTitleColor, setHeroTitleColor] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_title_color ?? themeDefaults.heroTitle : themeDefaults.heroTitle
  );
  const [heroBrightness, setHeroBrightness] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_brightness ?? 1 : 1
  );
  // The cover's own darkness when no custom theme is on, so the editor starts looking like the live page.
  const defaultHeroOverlay = activeCapsule.type === "group" ? 0.62 : 0.3;
  const [heroImageOpacity, setHeroImageOpacity] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_overlay_opacity ?? defaultHeroOverlay : defaultHeroOverlay
  );
  const [heroMistOpacity, setHeroMistOpacity] = useState(
    isEditingSavedCustom ? activeCapsule.custom_hero_mist_opacity ?? themeDefaults.heroMist : themeDefaults.heroMist
  );
  const [highlightColor, setHighlightColor] = useState(
    isEditingSavedCustom ? activeCapsule.custom_highlight_color ?? themeDefaults.highlight : themeDefaults.highlight
  );
  const [isSaving, setIsSaving] = useState(false);
  const [themeName, setThemeName] = useState("");
  const [expandedFields, setExpandedFields] = useState<Record<string, boolean>>({});
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);
  const [homeSubOpen, setHomeSubOpen] = useState(false);
  const [savedThemes, setSavedThemes] = useState<SavedThemeSet[]>(
    readThemeSets(activeCapsule.custom_themes)
  );
  const [selectedThemeName, setSelectedThemeName] = useState(
    activeCapsule.active_custom_theme_name ?? "__none__"
  );
  const hasSyncedSelectedThemeOnLoad = useRef(false);

  const buildEditorSnapshot = (v: Record<string, unknown>) =>
    JSON.stringify({
      pageNavbarColors: v.pageNavbarColors,
      pageNavbarTextColors: v.pageNavbarTextColors,
      pageBackgrounds: v.pageBackgrounds,
      pageSurfaceColors: v.pageSurfaceColors,
      pageTextColors: v.pageTextColors,
      pageImageUrls: v.pageImageUrls,
      pageImagePaths: v.pageImagePaths,
      pageBackgroundOpacities: v.pageBackgroundOpacities,
      pageSurfaceOpacities: v.pageSurfaceOpacities,
      pageBackgroundBrightness: v.pageBackgroundBrightness,
      fontFamily: v.fontFamily,
      fontScale: v.fontScale,
      heroTitleColor: v.heroTitleColor,
      heroBrightness: v.heroBrightness,
      heroImageOpacity: v.heroImageOpacity,
      heroMistOpacity: v.heroMistOpacity,
      highlightColor: v.highlightColor,
    });

  const initialEditorSnapshotRef = useRef<string | null>(null);
  if (initialEditorSnapshotRef.current === null) {
    initialEditorSnapshotRef.current = buildEditorSnapshot({
      pageNavbarColors,
      pageNavbarTextColors,
      pageBackgrounds,
      pageSurfaceColors,
      pageTextColors,
      pageImageUrls,
      pageImagePaths,
      pageBackgroundOpacities,
      pageSurfaceOpacities,
      pageBackgroundBrightness,
      fontFamily,
      fontScale,
      heroTitleColor,
      heroBrightness,
      heroImageOpacity,
      heroMistOpacity,
      highlightColor,
    });
  }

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
    pageBackgroundBrightness: clonePageOpacityMap(pageBackgroundBrightness),
    fontFamily,
    fontScale,
    heroTitleColor,
    heroBrightness,
    heroImageOpacity,
    heroMistOpacity,
    highlightColor,
    createdBy: user?.id,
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
    pageBackgroundBrightness: isPageOpacityMap(theme.pageBackgroundBrightness)
      ? clonePageOpacityMap(theme.pageBackgroundBrightness)
      : createUniformPageOpacityMap(1),
    fontFamily: theme.fontFamily ?? "serif",
    fontScale: theme.fontScale ?? "default",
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
    setPageBackgroundBrightness(
      clonePageOpacityMap(normalized.pageBackgroundBrightness ?? createUniformPageOpacityMap(1))
    );
    setFontFamily(normalized.fontFamily ?? "serif");
    setFontScale(normalized.fontScale ?? "default");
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
    if (!isCapsuleAdmin) {
      toast.error("Only the capsule owner or an admin can save theme sets");
      return;
    }
    const trimmed = themeName.trim();
    if (!trimmed) {
      toast.error("Add a theme name first");
      return;
    }
    if (Object.keys(pageImageFiles).length > 0) {
      toast.error("Apply image uploads first, then save a theme set.");
      return;
    }
    const legacyCreatorId = activeCapsule.created_by ?? undefined;
    const isExistingTheme = savedThemes.some((theme) => theme.name === trimmed);
    const ownThemeCount = savedThemes.filter(
      (theme) => (theme.createdBy ?? legacyCreatorId) === user?.id
    ).length;
    if (!isExistingTheme && ownThemeCount >= MAX_THEMES_PER_USER) {
      toast.error(
        `You can save up to ${MAX_THEMES_PER_USER} themes per capsule. Delete a saved theme first.`
      );
      return;
    }
    const nextTheme = normalizeThemeSet(createCurrentThemeSnapshot(trimmed));
    const filtered = savedThemes.filter((theme) => theme.name !== trimmed).map(normalizeThemeSet);
    const nextThemes = [nextTheme, ...filtered];
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from("capsules")
        .update({
          custom_themes: nextThemes,
          active_custom_theme_name: trimmed,
          theme_mood: "custom",
          custom_navbar_color: nextTheme.pageNavbarColors.home,
          custom_navbar_text_color:
            nextTheme.pageNavbarTextColors?.home ?? fallbackNavbarText,
          custom_background_color: nextTheme.pageBackgrounds.home,
          custom_text_color: nextTheme.pageTextColors.home,
          custom_background_opacity: Math.min(
            Math.max(nextTheme.pageBackgroundOpacities.home, 0),
            1
          ),
          custom_hero_title_color: nextTheme.heroTitleColor,
          custom_hero_brightness: Math.min(Math.max(nextTheme.heroBrightness, 0.4), 1.8),
          custom_hero_overlay_opacity: Math.min(Math.max(nextTheme.heroImageOpacity, 0), 1),
          custom_hero_mist_opacity: Math.min(
            Math.max(nextTheme.heroMistOpacity ?? themeDefaults.heroMist, 0),
            1
          ),
          custom_highlight_color: nextTheme.highlightColor ?? themeDefaults.highlight,
          custom_page_navbar_colors: nextTheme.pageNavbarColors,
          custom_page_navbar_text_colors:
            nextTheme.pageNavbarTextColors ?? createUniformPageColorMap(fallbackNavbarText),
          custom_page_backgrounds: nextTheme.pageBackgrounds,
          custom_page_background_opacities: nextTheme.pageBackgroundOpacities,
          custom_page_surface_colors:
            nextTheme.pageSurfaceColors ?? createUniformPageColorMap(fallbackBg),
          custom_page_surface_opacities:
            nextTheme.pageSurfaceOpacities ?? createUniformPageOpacityMap(0.55),
          custom_page_background_brightness:
            nextTheme.pageBackgroundBrightness ?? createUniformPageOpacityMap(1),
          custom_font_family: nextTheme.fontFamily ?? "serif",
          custom_font_scale: nextTheme.fontScale ?? "default",
          custom_page_text_colors: nextTheme.pageTextColors,
          custom_page_background_images: nextTheme.pageBackgroundImages,
          custom_page_background_image_paths:
            nextTheme.pageBackgroundImagePaths ?? createEmptyPageImageMap(),
        })
        .eq("id", activeCapsule.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Could not save theme set for this capsule");
      setSavedThemes(nextThemes);
      setSelectedThemeName(trimmed);
      setThemeName("");
      setMood("custom");
      await refreshCapsules();
      toast.success(`Saved theme set "${trimmed}"`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not persist theme set");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteThemeSet = async () => {
    if (!isCapsuleAdmin) {
      toast.error("Only the capsule owner or an admin can delete theme sets");
      return;
    }
    if (selectedThemeName === "__none__") return;
    const deletingActiveTheme = selectedThemeName === activeCapsule.active_custom_theme_name;
    const nextThemes = savedThemes
      .filter((theme) => theme.name !== selectedThemeName)
      .map(normalizeThemeSet);
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from("capsules")
        .update({
          custom_themes: nextThemes,
          active_custom_theme_name: deletingActiveTheme ? null : selectedThemeName,
        })
        .eq("id", activeCapsule.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Could not delete theme set for this capsule");
      setSavedThemes(nextThemes);
      if (deletingActiveTheme) setSelectedThemeName("__none__");
      await refreshCapsules();
      toast.success(`Deleted theme set "${selectedThemeName}"`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete theme set");
    } finally {
      setIsSaving(false);
    }
  };

  // Re-seed the editor from a preset mood's defaults. Used when the shared mood
  // changes while this page is open, so the editor (and its preview) convert
  // along with the rest of the capsule instead of staying on the old preset.
  const applyPresetDefaultsToState = (presetMood: MoodTheme) => {
    const defaults = getThemeDefaults(presetMood, activeCapsule.type);
    const presetImage =
      activeCapsule.type === "group"
        ? GROUP_PRESET_THEME_BACKGROUNDS[presetMood] ?? ""
        : PRESET_THEME_BACKGROUNDS[presetMood] ?? "";
    setPageNavbarColors(createUniformPageColorMap(defaults.navbar));
    setPageNavbarTextColors(createUniformPageColorMap(defaults.navbarText));
    setPageBackgrounds(createUniformPageColorMap(defaults.background));
    setPageSurfaceColors(createUniformPageColorMap(defaults.background));
    setPageTextColors(createUniformPageColorMap(defaults.text));
    setPageImageUrls({
      home: presetImage,
      timeline: presetImage,
      gallery: presetImage,
      add: presetImage,
      settings: presetImage,
    });
    setPageImagePaths(createEmptyPageImageMap());
    setPageImageFiles({});
    setPageBackgroundOpacities(createUniformPageOpacityMap(0.68));
    setPageSurfaceOpacities(createUniformPageOpacityMap(0.55));
    setPageBackgroundBrightness(createUniformPageOpacityMap(1));
    setFontFamily("serif");
    setFontScale("default");
    setHeroTitleColor(defaults.heroTitle);
    setHeroBrightness(1);
    setHeroImageOpacity(defaultHeroOverlay);
    setHeroMistOpacity(defaults.heroMist);
    setHighlightColor(defaults.highlight);
    setSelectedThemeName("__none__");
    initialEditorSnapshotRef.current = buildEditorSnapshot({
      pageNavbarColors: createUniformPageColorMap(defaults.navbar),
      pageNavbarTextColors: createUniformPageColorMap(defaults.navbarText),
      pageBackgrounds: createUniformPageColorMap(defaults.background),
      pageSurfaceColors: createUniformPageColorMap(defaults.background),
      pageTextColors: createUniformPageColorMap(defaults.text),
      pageImageUrls: {
        home: presetImage,
        timeline: presetImage,
        gallery: presetImage,
        add: presetImage,
        settings: presetImage,
      },
      pageImagePaths: createEmptyPageImageMap(),
      pageBackgroundOpacities: createUniformPageOpacityMap(0.68),
      pageSurfaceOpacities: createUniformPageOpacityMap(0.55),
      pageBackgroundBrightness: createUniformPageOpacityMap(1),
      fontFamily: "serif",
      fontScale: "default",
      heroTitleColor: defaults.heroTitle,
      heroBrightness: 1,
      heroImageOpacity: defaultHeroOverlay,
      heroMistOpacity: defaults.heroMist,
      highlightColor: defaults.highlight,
    });
  };

  useEffect(() => {
    if (mood !== "custom") applyPresetDefaultsToState(mood);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood]);

  // Copy every per-page setting from the page being edited to all pages at once.
  // (Fonts and the hero title colour are already capsule-wide, so they need no copy.)
  const applyCurrentPageToAllPages = () => {
    const src = selectedPage;
    const uniform = <T,>(value: T): Record<EditablePage, T> => ({
      home: value,
      timeline: value,
      gallery: value,
      add: value,
      settings: value,
    });
    setPageNavbarColors(createUniformPageColorMap(pageNavbarColors[src]));
    setPageNavbarTextColors(createUniformPageColorMap(pageNavbarTextColors[src]));
    setPageBackgrounds(createUniformPageColorMap(pageBackgrounds[src]));
    setPageSurfaceColors(createUniformPageColorMap(pageSurfaceColors[src]));
    setPageTextColors(createUniformPageColorMap(pageTextColors[src]));
    setPageBackgroundOpacities(createUniformPageOpacityMap(pageBackgroundOpacities[src]));
    setPageSurfaceOpacities(createUniformPageOpacityMap(pageSurfaceOpacities[src]));
    setPageBackgroundBrightness(createUniformPageOpacityMap(pageBackgroundBrightness[src]));
    setPageImageUrls(uniform(pageImageUrls[src]));
    // Only the source page keeps ownership of the saved storage file, so clearing
    // the image on a copied page later can't delete the shared file.
    setPageImagePaths({ ...uniform(""), [src]: pageImagePaths[src] });
    const srcFile = pageImageFiles[src];
    setPageImageFiles(srcFile ? uniform(srcFile) : {});
    toast.success(`Copied ${pageOptions.find((p) => p.id === src)?.label ?? "page"} settings to all pages`);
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
        custom_page_background_brightness: clonePageOpacityMap(pageBackgroundBrightness),
        custom_font_family: fontFamily,
        custom_font_scale: fontScale,
        custom_page_text_colors: clonePageColorMap(pageTextColors),
        custom_page_background_images: clonePageImageMap(pageImageUrls),
        custom_page_background_image_paths: clonePageImageMap(pageImagePaths),
        custom_themes: savedThemes.map(normalizeThemeSet),
        active_custom_theme_name: selectedThemeName === "__none__" ? null : selectedThemeName,
        theme_mood: "custom",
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

      const existingSelectedTheme = savedThemes.find(
        (theme) => theme.name === selectedThemeName
      );
      const snapshotForSelectedTheme: SavedThemeSet = normalizeThemeSet({
        ...createCurrentThemeSnapshot(selectedThemeName === "__none__" ? "" : selectedThemeName),
        createdBy: existingSelectedTheme?.createdBy ?? user?.id,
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
            ];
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
    const defaultMood: MoodTheme = activeCapsule.type === "group" ? "azure-skies" : "twilight-reverie";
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
          custom_page_background_brightness: null,
          custom_font_family: null,
          custom_font_scale: null,
          custom_page_text_colors: null,
          custom_page_background_images: null,
          custom_page_background_image_paths: null,
          custom_themes: null,
          active_custom_theme_name: null,
          theme_mood: defaultMood,
        })
        .eq("id", activeCapsule.id);
      if (error) throw error;
      setMood(defaultMood);
      await refreshCapsules();
      toast.success("Capsule styling reset to default");
      navigate(activeCapsule ? `/capsule/${activeCapsule.id}/home` : "/app/profile");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reset capsule style");
    } finally {
      setIsSaving(false);
    }
  };

  // Everything the editor shows, in the same shape the capsule stores it. The preview frame overlays this on the saved capsule.
  // Coming from a preset with no edits yet, send no draft at all: the frame then renders the real
  // preset page, so its colours match the actual page exactly. The first edit sends the draft
  // marked as custom, and the preview switches to the custom rendering being built.
  const editorSnapshot = buildEditorSnapshot({
    pageNavbarColors,
    pageNavbarTextColors,
    pageBackgrounds,
    pageSurfaceColors,
    pageTextColors,
    pageImageUrls,
    pageImagePaths,
    pageBackgroundOpacities,
    pageSurfaceOpacities,
    pageBackgroundBrightness,
    fontFamily,
    fontScale,
    heroTitleColor,
    heroBrightness,
    heroImageOpacity,
    heroMistOpacity,
    highlightColor,
  });
  const isPristinePreset =
    !isEditingSavedCustom && editorSnapshot === initialEditorSnapshotRef.current;
  const draft = useMemo(
    () =>
      isPristinePreset
        ? null
        : ({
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
      custom_page_navbar_colors: pageNavbarColors,
      custom_page_navbar_text_colors: pageNavbarTextColors,
      custom_page_backgrounds: pageBackgrounds,
      custom_page_background_opacities: pageBackgroundOpacities,
      custom_page_surface_colors: pageSurfaceColors,
      custom_page_surface_opacities: pageSurfaceOpacities,
      custom_page_background_brightness: pageBackgroundBrightness,
      custom_font_family: fontFamily,
      custom_font_scale: fontScale,
      custom_page_text_colors: pageTextColors,
      custom_page_background_images: pageImageUrls,
      theme_mood: "custom",
    }),
    [
      heroBrightness,
      heroImageOpacity,
      heroMistOpacity,
      heroTitleColor,
      highlightColor,
      pageBackgroundOpacities,
      pageBackgrounds,
      pageImageUrls,
      pageNavbarColors,
      pageNavbarTextColors,
      pageSurfaceColors,
      pageSurfaceOpacities,
      pageBackgroundBrightness,
      fontFamily,
      fontScale,
      pageTextColors,
      isPristinePreset,
    ]
  );
  const previewBase = `/capsule/${activeCapsule.id}`;
  const previewPath = `${previewBase}/${selectedPage === "add" ? "add" : selectedPage}`;

  const colorField = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    children?: ReactNode
  ) => {
    const expanded = !!expandedFields[label];
    return (
      <div className="otc-cz-field">
        <div className="otc-cz-colorrow">
          <span className="otc-cz-label">{label}</span>
          <span className="otc-cz-colorvals">
            <label className="otc-cz-color">
              <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
              <span>{value.toUpperCase()}</span>
            </label>
            {children && (
              <button
                type="button"
                className="otc-cz-chevron"
                aria-label={expanded ? `Hide ${label} options` : `Show ${label} options`}
                aria-expanded={expanded}
                onClick={() => setExpandedFields((prev) => ({ ...prev, [label]: !prev[label] }))}
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
            )}
          </span>
        </div>
        {expanded && children}
      </div>
    );
  };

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

  const currentPageLabel = pageOptions.find((page) => page.id === selectedPage)?.label ?? "Home";

  // The editor backdrop is the home page's correct background right now:
  // the chosen home image, then the capsule hero, then the current preset's artwork.
  const customizeBackdropSrc =
    pageImageUrls.home ||
    activeCapsule.hero_image_url ||
    (!isEditingSavedCustom
      ? activeCapsule.type === "group"
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ||
    (activeCapsule.type === "group" ? groupHeroBg : "/capsule-hero.jpg");

  const settingsPath = `/capsule/${activeCapsule.id}/settings`;

  return (
    <div className="otc-cz">
      <img
        src={customizeBackdropSrc}
        alt=""
        className="otc-cz-bg"
        style={{ filter: `brightness(${pageBackgroundBrightness.home ?? 1})` }}
      />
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
              <div
                className="otc-cz-preview-pages"
                onMouseLeave={() => {
                  setPageMenuOpen(false);
                  setHomeMenuOpen(false);
                  setHomeSubOpen(false);
                }}
              >
                <div className="otc-cz-dropdown-wrap">
                  <button
                    type="button"
                    className="otc-cz-dropdown-btn"
                    aria-haspopup="menu"
                    aria-expanded={pageMenuOpen}
                    onClick={() => {
                      setPageMenuOpen((value) => !value);
                      setHomeSubOpen(selectedPage === "home");
                      setHomeMenuOpen(false);
                    }}
                  >
                    {currentPageLabel}
                    <ChevronDown className={`h-4 w-4 transition-transform ${pageMenuOpen ? "rotate-180" : ""}`} />
                  </button>
                  {pageMenuOpen && (
                    <div className="otc-cz-dropdown-panel otc-cz-dropdown-panel-left" role="menu" aria-label="Choose page">
                      {pageOptions.map((page) => (
                        <div key={page.id}>
                          <div className="otc-cz-dropdown-group">
                            <button
                              type="button"
                              role="menuitem"
                              className={`otc-cz-dropdown-item${selectedPage === page.id ? " is-active" : ""}`}
                              onClick={() => {
                                setSelectedPage(page.id);
                                setPageMenuOpen(false);
                              }}
                            >
                              {page.label}
                            </button>
                            {page.id === "home" && (
                              <button
                                type="button"
                                className="otc-cz-dropdown-chevron"
                                aria-label="Home views"
                                aria-expanded={homeSubOpen}
                                onClick={() => setHomeSubOpen((value) => !value)}
                              >
                                <ChevronDown className={`h-4 w-4 transition-transform ${homeSubOpen ? "rotate-180" : ""}`} />
                              </button>
                            )}
                          </div>
                          {page.id === "home" && homeSubOpen && (
                            <div className="otc-cz-dropdown-sub">
                              <button
                                type="button"
                                role="menuitem"
                                className={`otc-cz-dropdown-item otc-cz-dropdown-item-sub${selectedPage === "home" && homeView === "cover" ? " is-active" : ""}`}
                                onClick={() => {
                                  setSelectedPage("home");
                                  setHomeView("cover");
                                  setPageMenuOpen(false);
                                }}
                              >
                                Cover
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                className={`otc-cz-dropdown-item otc-cz-dropdown-item-sub${selectedPage === "home" && homeView === "memories" ? " is-active" : ""}`}
                                onClick={() => {
                                  setSelectedPage("home");
                                  setHomeView("memories");
                                  setPageMenuOpen(false);
                                }}
                              >
                                Memories
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {selectedPage === "home" && (
                  <div className="otc-cz-dropdown-wrap">
                    <button
                      type="button"
                      className="otc-cz-dropdown-btn otc-cz-dropdown-btn-sm"
                      aria-haspopup="menu"
                      aria-expanded={homeMenuOpen}
                      onClick={() => {
                        setHomeMenuOpen((value) => !value);
                        setPageMenuOpen(false);
                      }}
                    >
                      {homeView === "cover" ? "Cover" : "Memories"}
                      <ChevronDown className={`h-4 w-4 transition-transform ${homeMenuOpen ? "rotate-180" : ""}`} />
                    </button>
                    {homeMenuOpen && (
                      <div className="otc-cz-dropdown-panel" role="menu" aria-label="Home view">
                        <button
                          type="button"
                          role="menuitem"
                          className={`otc-cz-dropdown-item${homeView === "cover" ? " is-active" : ""}`}
                          onClick={() => {
                            setHomeView("cover");
                            setHomeMenuOpen(false);
                          }}
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className={`otc-cz-dropdown-item${homeView === "memories" ? " is-active" : ""}`}
                          onClick={() => {
                            setHomeView("memories");
                            setHomeMenuOpen(false);
                          }}
                        >
                          Memories
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <LivePreview
              path={previewPath}
              draft={draft}
              query={selectedPage === "home" && homeView === "memories" ? "otcView=memories" : ""}
            />
          </main>

          <section className="otc-cz-props">
            <p className="otc-cz-props-title">
              <Sparkles className="w-4 h-4" /> Customization Properties
            </p>
            <div className="otc-cz-props-body">
              {(tab === "page" || tab === "typography") && (
                <button
                  type="button"
                  className="otc-cz-ghost"
                  onClick={applyCurrentPageToAllPages}
                  disabled={!isCapsuleAdmin}
                >
                  <Copy className="h-4 w-4" /> Apply to all pages
                </button>
              )}

              {tab === "page" && (
                <>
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
                  {colorField(
                    "Background Color",
                    pageBackgrounds[selectedPage],
                    (value) => setPageBackgrounds((prev) => ({ ...prev, [selectedPage]: value })),
                    <>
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
                      {sliderField(
                        "Background Brightness",
                        `${Math.round((pageBackgroundBrightness[selectedPage] ?? 1) * 100)}%`,
                        {
                          min: 0.5,
                          max: 1.5,
                          step: 0.01,
                          value: pageBackgroundBrightness[selectedPage] ?? 1,
                          onChange: (value) => setPageBackgroundBrightness((prev) => ({ ...prev, [selectedPage]: value })),
                        }
                      )}
                    </>
                  )}
                  {colorField(
                    "Box Surface Color",
                    pageSurfaceColors[selectedPage],
                    (value) => setPageSurfaceColors((prev) => ({ ...prev, [selectedPage]: value })),
                    sliderField(
                      "Box Surface Opacity",
                      `${Math.round((pageSurfaceOpacities[selectedPage] ?? 0.55) * 100)}%`,
                      {
                        min: 0.08,
                        max: 1,
                        step: 0.01,
                        value: pageSurfaceOpacities[selectedPage] ?? 0.55,
                        onChange: (value) => setPageSurfaceOpacities((prev) => ({ ...prev, [selectedPage]: value })),
                      }
                    )
                  )}
                  {colorField("Highlight / Button Color", highlightColor, setHighlightColor)}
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
                  <div className="otc-cz-field">
                    <span className="otc-cz-label">Font Style</span>
                    <select
                      className="otc-cz-select"
                      value={fontFamily}
                      onChange={(event) => setFontFamily(event.target.value)}
                      disabled={!isCapsuleAdmin}
                    >
                      <option value="serif">Elegant Serif</option>
                      <option value="script">Romantic Script</option>
                      <option value="sans">Clean Sans</option>
                    </select>
                  </div>
                  <div className="otc-cz-field">
                    <span className="otc-cz-label">Font Size</span>
                    <select
                      className="otc-cz-select"
                      value={fontScale}
                      onChange={(event) => setFontScale(event.target.value)}
                      disabled={!isCapsuleAdmin}
                    >
                      <option value="compact">Compact</option>
                      <option value="default">Default</option>
                      <option value="large">Large</option>
                    </select>
                  </div>
                </>
              )}

              {tab === "advanced" && (
                <>
                  <div className="otc-cz-field">
                    <span className="otc-cz-label">Preset Theme</span>
                    <select
                      className="otc-cz-select"
                      value={mood}
                      onChange={(event) => setMood(event.target.value as MoodTheme)}
                      disabled={!isCapsuleAdmin}
                      aria-label="Preset theme"
                    >
                      <option value="twilight-reverie">Twilight Reverie</option>
                      <option value="soft-love">Rose Glow</option>
                      <option value="azure-skies">Azure Dreams</option>
                      <option value="golden-memories">Golden Hour</option>
                      <option value="night-nostalgia">Midnight Whispers</option>
                      <option value="crimson-velvet">Crimson Romance</option>
                      <option value="custom">Your Own World</option>
                    </select>
                  </div>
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
                        placeholder="Theme name"
                      />
                      <button
                        type="button"
                        className="otc-cz-ghost"
                        onClick={() => void saveThemeSet()}
                        disabled={!isCapsuleAdmin || isSaving}
                      >
                        <Save className="w-4 h-4" /> Save
                      </button>
                      <button
                        type="button"
                        className="otc-cz-ghost otc-cz-danger"
                        onClick={() => void deleteThemeSet()}
                        disabled={!isCapsuleAdmin || isSaving || selectedThemeName === "__none__"}
                      >
                        Delete
                      </button>
                    </div>
                    <p className="otc-cz-note">
                      You can save up to {MAX_THEMES_PER_USER} themes per capsule. Saved themes are
                      shared with all capsule members.
                    </p>
                  </div>
                  <div className="otc-cz-row otc-cz-resets">
                    <button
                      type="button"
                      className="otc-cz-ghost otc-cz-danger"
                      onClick={() => void resetAndApplyDefaults()}
                      disabled={!isCapsuleAdmin || isSaving}
                    >
                      <RefreshCcw className="w-4 h-4" /> Reset to Normal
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
