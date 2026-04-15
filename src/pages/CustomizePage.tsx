import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  ImagePlus,
  Palette,
  RefreshCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { type MoodTheme, useMood } from "@/hooks/useMood";
import { supabase } from "@/integrations/supabase/client";
import heroBg from "@/assets/hero-bg.jpg";
import groupHeroBg from "@/assets/group-hero.jpg";

type EditablePage = "home" | "timeline" | "gallery" | "add" | "settings";
type PageColorMap = Record<EditablePage, string>;
type PageImageMap = Record<EditablePage, string>;
type PageOpacityMap = Record<EditablePage, number>;

type SavedThemeSet = {
  name: string;
  createdAt: string;
  navbarColor?: string;
  pageNavbarColors: PageColorMap;
  pageNavbarTextColors?: PageColorMap;
  pageBackgrounds: PageColorMap;
  pageTextColors: PageColorMap;
  pageBackgroundImages: PageImageMap;
  backgroundOpacity?: number;
  pageBackgroundOpacities: PageOpacityMap;
  heroTitleColor: string;
  heroBrightness: number;
  heroImageOpacity: number;
  heroMistOpacity?: number;
  highlightColor?: string;
};

const pageOptions: Array<{ id: EditablePage; label: string; hint: string }> = [
  { id: "home", label: "Home", hint: "Hero and first impression" },
  { id: "timeline", label: "Timeline", hint: "Story flow" },
  { id: "gallery", label: "Gallery", hint: "Memory grid" },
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
      (row.pageNavbarColors === undefined || isPageColorMap(row.pageNavbarColors)) &&
      (row.pageNavbarTextColors === undefined || isPageColorMap(row.pageNavbarTextColors)) &&
      (row.pageBackgroundOpacities === undefined || isPageOpacityMap(row.pageBackgroundOpacities))
    );
  });
}

export default function CustomizePage() {
  const { activeCapsule, isCapsuleOwner, refreshCapsules } = useAuth();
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
  const fallbackBg = activeCapsule.custom_background_color ?? themeDefaults.background;
  const fallbackText = activeCapsule.custom_text_color ?? themeDefaults.text;
  const fallbackNavbar = activeCapsule.custom_navbar_color ?? themeDefaults.navbar;
  const fallbackNavbarText = activeCapsule.custom_navbar_text_color ?? themeDefaults.navbarText;
  const fallbackOpacity = activeCapsule.custom_background_opacity ?? 0.68;
  const looseImageUrls = readLoosePageMap(activeCapsule.custom_page_background_images);
  const looseImagePaths = readLoosePageMap(activeCapsule.custom_page_background_image_paths);

  const [selectedPage, setSelectedPage] = useState<EditablePage>("home");
  const [pageNavbarColors, setPageNavbarColors] = useState<PageColorMap>({
    home: isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors.home
      : fallbackNavbar,
    timeline: isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors.timeline
      : fallbackNavbar,
    gallery: isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors.gallery
      : fallbackNavbar,
    add: isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors.add
      : fallbackNavbar,
    settings: isPageColorMap(activeCapsule.custom_page_navbar_colors)
      ? activeCapsule.custom_page_navbar_colors.settings
      : fallbackNavbar,
  });
  const [pageNavbarTextColors, setPageNavbarTextColors] = useState<PageColorMap>({
    home: isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors.home
      : fallbackNavbarText,
    timeline: isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors.timeline
      : fallbackNavbarText,
    gallery: isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors.gallery
      : fallbackNavbarText,
    add: isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors.add
      : fallbackNavbarText,
    settings: isPageColorMap(activeCapsule.custom_page_navbar_text_colors)
      ? activeCapsule.custom_page_navbar_text_colors.settings
      : fallbackNavbarText,
  });
  const [pageBackgrounds, setPageBackgrounds] = useState<PageColorMap>({
    home: isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds.home
      : fallbackBg,
    timeline: isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds.timeline
      : fallbackBg,
    gallery: isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds.gallery
      : fallbackBg,
    add: isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds.add
      : fallbackBg,
    settings: isPageColorMap(activeCapsule.custom_page_backgrounds)
      ? activeCapsule.custom_page_backgrounds.settings
      : fallbackBg,
  });
  const [pageTextColors, setPageTextColors] = useState<PageColorMap>({
    home: isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors.home
      : fallbackText,
    timeline: isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors.timeline
      : fallbackText,
    gallery: isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors.gallery
      : fallbackText,
    add: isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors.add
      : fallbackText,
    settings: isPageColorMap(activeCapsule.custom_page_text_colors)
      ? activeCapsule.custom_page_text_colors.settings
      : fallbackText,
  });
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
  const [pageBackgroundOpacities, setPageBackgroundOpacities] = useState<PageOpacityMap>({
    home: isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities.home
      : fallbackOpacity,
    timeline: isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities.timeline
      : fallbackOpacity,
    gallery: isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities.gallery
      : fallbackOpacity,
    add: isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities.add
      : fallbackOpacity,
    settings: isPageOpacityMap(activeCapsule.custom_page_background_opacities)
      ? activeCapsule.custom_page_background_opacities.settings
      : fallbackOpacity,
  });
  const [heroTitleColor, setHeroTitleColor] = useState(
    activeCapsule.custom_hero_title_color ?? themeDefaults.heroTitle
  );
  const [heroBrightness, setHeroBrightness] = useState(
    activeCapsule.custom_hero_brightness ?? 1
  );
  const [heroImageOpacity, setHeroImageOpacity] = useState(
    activeCapsule.custom_hero_overlay_opacity ?? 0.62
  );
  const [heroMistOpacity, setHeroMistOpacity] = useState(
    activeCapsule.custom_hero_mist_opacity ?? themeDefaults.heroMist
  );
  const [highlightColor, setHighlightColor] = useState(
    activeCapsule.custom_highlight_color ?? themeDefaults.highlight
  );
  const [isSaving, setIsSaving] = useState(false);
  const [themeName, setThemeName] = useState("");
  const [savedThemes, setSavedThemes] = useState<SavedThemeSet[]>(
    readThemeSets(activeCapsule.custom_themes)
  );
  const [selectedThemeName, setSelectedThemeName] = useState(
    activeCapsule.active_custom_theme_name ?? "__none__"
  );

  const pageFileInputRef = useRef<HTMLInputElement>(null);

  const pageTint = useMemo(
    () =>
      hexToRgba(
        pageBackgrounds[selectedPage],
        Math.min(Math.max(pageBackgroundOpacities[selectedPage] ?? fallbackOpacity, 0), 1)
      ),
    [fallbackOpacity, pageBackgroundOpacities, pageBackgrounds, selectedPage]
  );
  const uiPanelTint = useMemo(
    () => hexToRgba(pageBackgrounds[selectedPage], 0.24),
    [pageBackgrounds, selectedPage]
  );
  const uiCardTint = useMemo(
    () => hexToRgba(pageBackgrounds[selectedPage], 0.34),
    [pageBackgrounds, selectedPage]
  );
  const isUiDark = useMemo(
    () => getHexLuminance(pageBackgrounds[selectedPage]) < 0.45,
    [pageBackgrounds, selectedPage]
  );
  const uiTextPrimary = isUiDark ? "rgba(255, 244, 248, 0.96)" : "rgba(44, 20, 31, 0.96)";
  const uiTextMuted = isUiDark ? "rgba(255, 226, 236, 0.82)" : "rgba(74, 40, 56, 0.82)";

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

  const applyThemeSet = (name: string) => {
    if (name === "__none__") {
      setSelectedThemeName("__none__");
      return;
    }
    const found = savedThemes.find((theme) => theme.name === name);
    if (!found) return;
    const resolvedNavbarColors = found.pageNavbarColors ?? {
      home: found.navbarColor ?? fallbackNavbar,
      timeline: found.navbarColor ?? fallbackNavbar,
      gallery: found.navbarColor ?? fallbackNavbar,
      add: found.navbarColor ?? fallbackNavbar,
      settings: found.navbarColor ?? fallbackNavbar,
    };
    const resolvedBackgroundOpacities = found.pageBackgroundOpacities ?? {
      home: found.backgroundOpacity ?? fallbackOpacity,
      timeline: found.backgroundOpacity ?? fallbackOpacity,
      gallery: found.backgroundOpacity ?? fallbackOpacity,
      add: found.backgroundOpacity ?? fallbackOpacity,
      settings: found.backgroundOpacity ?? fallbackOpacity,
    };
    const resolvedNavbarTextColors = found.pageNavbarTextColors ?? {
      home: fallbackNavbarText,
      timeline: fallbackNavbarText,
      gallery: fallbackNavbarText,
      add: fallbackNavbarText,
      settings: fallbackNavbarText,
    };

    setPageNavbarColors(resolvedNavbarColors);
    setPageNavbarTextColors(resolvedNavbarTextColors);
    setPageBackgrounds(found.pageBackgrounds);
    setPageTextColors(found.pageTextColors);
    setPageImageUrls(found.pageBackgroundImages);
    setPageBackgroundOpacities(resolvedBackgroundOpacities);
    setHeroTitleColor(found.heroTitleColor);
    setHeroBrightness(found.heroBrightness);
    setHeroImageOpacity(found.heroImageOpacity);
    setHeroMistOpacity(found.heroMistOpacity ?? themeDefaults.heroMist);
    setHighlightColor(found.highlightColor ?? themeDefaults.highlight);
    setSelectedThemeName(found.name);
    toast.success(`Applied "${found.name}" preview`);
  };

  const saveThemeSet = () => {
    const trimmed = themeName.trim();
    if (!trimmed) {
      toast.error("Add a theme name first");
      return;
    }
    const nextTheme: SavedThemeSet = {
      name: trimmed,
      createdAt: new Date().toISOString(),
      navbarColor: pageNavbarColors.home,
      pageNavbarColors,
      pageNavbarTextColors,
      pageBackgrounds,
      pageTextColors,
      pageBackgroundImages: pageImageUrls,
      backgroundOpacity: pageBackgroundOpacities.home,
      pageBackgroundOpacities,
      heroTitleColor,
      heroBrightness,
      heroImageOpacity,
      heroMistOpacity,
      highlightColor,
    };
    const filtered = savedThemes.filter((theme) => theme.name !== trimmed);
    setSavedThemes([nextTheme, ...filtered].slice(0, 20));
    setSelectedThemeName(trimmed);
    setThemeName("");
    toast.success(`Saved theme set "${trimmed}"`);
  };

  const resetDefaults = () => {
    setPageNavbarColors({
      home: themeDefaults.navbar,
      timeline: themeDefaults.navbar,
      gallery: themeDefaults.navbar,
      add: themeDefaults.navbar,
      settings: themeDefaults.navbar,
    });
    setPageBackgrounds({
      home: themeDefaults.background,
      timeline: themeDefaults.background,
      gallery: themeDefaults.background,
      add: themeDefaults.background,
      settings: themeDefaults.background,
    });
    setPageTextColors({
      home: themeDefaults.text,
      timeline: themeDefaults.text,
      gallery: themeDefaults.text,
      add: themeDefaults.text,
      settings: themeDefaults.text,
    });
    setPageNavbarTextColors({
      home: themeDefaults.navbarText,
      timeline: themeDefaults.navbarText,
      gallery: themeDefaults.navbarText,
      add: themeDefaults.navbarText,
      settings: themeDefaults.navbarText,
    });
    setPageImageUrls({ home: "", timeline: "", gallery: "", add: "", settings: "" });
    setPageImageFiles({});
    setPageBackgroundOpacities({
      home: 0.68,
      timeline: 0.68,
      gallery: 0.68,
      add: 0.68,
      settings: 0.68,
    });
    setHeroTitleColor(themeDefaults.heroTitle);
    setHeroBrightness(1);
    setHeroImageOpacity(0.62);
    setHeroMistOpacity(themeDefaults.heroMist);
    setHighlightColor(themeDefaults.highlight);
    setSelectedThemeName("__none__");
    toast.success("Preview reset to defaults");
  };

  const saveCustomization = async () => {
    if (!isCapsuleOwner) return;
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
        custom_page_navbar_colors: { ...pageNavbarColors },
        custom_page_navbar_text_colors: { ...pageNavbarTextColors },
        custom_page_backgrounds: { ...pageBackgrounds },
        custom_page_background_opacities: { ...pageBackgroundOpacities },
        custom_page_text_colors: { ...pageTextColors },
        custom_page_background_images: { ...pageImageUrls },
        custom_page_background_image_paths: { ...pageImagePaths },
        custom_themes: savedThemes,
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

      const { error } = await supabase.from("capsules").update(patch).eq("id", activeCapsule.id);
      if (error) throw error;
      await refreshCapsules();
      setMood("custom");
      toast.success("Customization saved across your capsule");
      navigate("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save customization");
    } finally {
      setIsSaving(false);
    }
  };

  const resetAndApplyDefaults = async () => {
    if (!isCapsuleOwner) return;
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
      navigate("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reset capsule style");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-10 relative overflow-hidden floral-vignette page-theme-bg">
      <div className="container mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-primary/80">Capsule Studio</p>
            <h1 className="font-display text-4xl font-bold" style={{ color: uiTextPrimary }}>
              Page-by-Page Customization
            </h1>
            <p className="mt-2" style={{ color: uiTextMuted }}>
              Pick a page on the left, edit that page in the center, tweak controls on the right.
            </p>
          </div>
          <Link to="/">
            <Button variant="outline" className="rounded-full">
              <ArrowLeft className="w-4 h-4" />
              Back Home
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_360px]">
          <aside
            className="glass-card-strong rounded-3xl p-4 space-y-2 h-fit"
            style={{
              background: uiPanelTint,
              borderColor: `${pageNavbarColors[selectedPage]}66`,
              color: uiTextPrimary,
            }}
          >
            <p className="text-xs uppercase tracking-[0.2em] text-primary/80 px-2 mb-2">Pages</p>
            {pageOptions.map((page) => (
              <button
                key={page.id}
                type="button"
                onClick={() => setSelectedPage(page.id)}
                className={`w-full text-left rounded-2xl border px-3 py-3 transition ${
                  selectedPage === page.id
                    ? "bg-primary/12 border-primary/40 shadow-soft"
                    : "bg-background/50 border-border/50 hover:bg-background/70"
                }`}
                style={
                  selectedPage === page.id
                    ? {
                        background: hexToRgba(pageNavbarColors[selectedPage], 0.2),
                        borderColor: `${pageNavbarColors[selectedPage]}88`,
                      }
                    : {
                        background: uiCardTint,
                        borderColor: `${pageNavbarColors[selectedPage]}55`,
                      }
                }
              >
                <p className="font-semibold" style={{ color: uiTextPrimary }}>{page.label}</p>
                <p className="text-xs mt-1" style={{ color: uiTextMuted }}>{page.hint}</p>
              </button>
            ))}
          </aside>

          <main
            className="glass-card-strong rounded-3xl p-4"
            style={{
              background: uiPanelTint,
              borderColor: `${pageNavbarColors[selectedPage]}66`,
              color: uiTextPrimary,
            }}
          >
            <div className="rounded-2xl overflow-hidden border border-border/55">
              <div
                className="h-12 px-4 flex items-center justify-between"
                style={{ background: pageNavbarColors[selectedPage], color: pageNavbarTextColors[selectedPage] }}
              >
                <div className="font-display text-lg">Our Time Capsule</div>
                <div className="text-xs uppercase tracking-[0.18em] opacity-90">{selectedPage} live preview</div>
              </div>

              {selectedPage === "home" ? (
                <div className="relative h-[460px] overflow-hidden">
                  <img
                    src={pageImageUrls.home || activeCapsule.hero_image_url || defaultHeroImage}
                    alt="Home hero preview"
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ filter: `brightness(${heroBrightness})` }}
                  />
                  <div className="absolute inset-0" style={{ background: heroOverlay }} />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, transparent 42%, rgba(10, 10, 18, 0.7) 100%)",
                      opacity: heroMistOpacity,
                    }}
                  />
                  <div className="relative z-10 h-full px-6 py-8 flex flex-col justify-center text-center">
                    <h2 className="font-display text-6xl font-bold" style={{ color: heroTitleColor }}>
                      Our Time Capsule
                    </h2>
                    <p className="mt-3 text-xl font-script" style={{ color: pageTextColors.home }}>
                      Every love story is beautiful, but ours is my favorite.
                    </p>
                    <p className="mt-2 text-sm font-semibold" style={{ color: pageTextColors.home }}>
                      Text color preview for home page typography.
                    </p>
                    <div className="mt-6">
                      <Button
                        className="rounded-full text-white"
                        style={{ backgroundColor: highlightColor }}
                      >
                        Enter Our Memories
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="h-[460px] p-6"
                  style={{
                    color: pageTextColors[selectedPage],
                    backgroundImage: pageImageUrls[selectedPage]
                      ? `linear-gradient(${pageTint}, ${pageTint}), url("${pageImageUrls[selectedPage]}")`
                      : undefined,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    backgroundColor: pageBackgrounds[selectedPage],
                  }}
                >
                    <div
                      className="rounded-2xl border p-5"
                      style={{ borderColor: `${pageNavbarColors[selectedPage]}88` }}
                    >
                    <p className="font-display text-4xl capitalize">{selectedPage}</p>
                    <p className="text-base mt-2">Focused preview for this page only.</p>
                  </div>
                  <div className="mt-4 grid sm:grid-cols-2 gap-3">
                    <div
                      className="rounded-xl border p-4"
                      style={{ borderColor: `${pageNavbarColors[selectedPage]}66` }}
                    >
                      <Sparkles className="w-4 h-4 mb-2" />
                      Primary surface
                    </div>
                    <div
                      className="rounded-xl border p-4"
                      style={{ borderColor: `${pageNavbarColors[selectedPage]}66` }}
                    >
                      <Palette className="w-4 h-4 mb-2" />
                      Secondary surface
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>

          <section
            className="glass-card-strong rounded-3xl p-5 max-h-[calc(100vh-10rem)] flex flex-col"
            style={{
              background: uiPanelTint,
              borderColor: `${pageNavbarColors[selectedPage]}66`,
              color: uiTextPrimary,
            }}
          >
            <div className="space-y-5 overflow-y-auto pr-1">
            <div
              className="space-y-3 rounded-2xl border p-4"
              style={{ borderColor: `${pageNavbarColors[selectedPage]}66`, background: uiCardTint }}
            >
              <Label>Saved Custom Theme Sets</Label>
              <Select value={selectedThemeName} onValueChange={(value) => applyThemeSet(value)}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Pick a saved set" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {savedThemes.map((theme) => (
                    <SelectItem key={theme.name} value={theme.name}>
                      {theme.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  value={themeName}
                  onChange={(event) => setThemeName(event.target.value)}
                  placeholder="Name this customization set"
                  className="rounded-full"
                  style={{ color: uiTextPrimary }}
                />
                <Button type="button" variant="outline" className="rounded-full" onClick={saveThemeSet}>
                  <Save className="w-4 h-4" />
                  Save
                </Button>
              </div>
            </div>

            <div
              className="space-y-4 rounded-2xl border p-4"
              style={{ borderColor: `${pageNavbarColors[selectedPage]}66`, background: uiCardTint }}
            >
              <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: uiTextMuted }}>
                Theme Core
              </p>
              <div className="space-y-2">
                <Label>Highlight Color</Label>
                <Input
                  type="color"
                  value={highlightColor}
                  onChange={(e) => setHighlightColor(e.target.value)}
                  className="h-12 p-2 rounded-xl"
                />
              </div>
              <div className="h-px bg-border/60" />

              <p className="text-sm font-semibold inline-flex items-center gap-2">
                <Eye className="w-4 h-4 text-primary" />
                {pageOptions.find((page) => page.id === selectedPage)?.label} Controls
              </p>

              <div className="space-y-2">
                <Label>Page Navbar Color</Label>
                <Input
                  type="color"
                  value={pageNavbarColors[selectedPage]}
                  onChange={(e) =>
                    setPageNavbarColors((prev) => ({ ...prev, [selectedPage]: e.target.value }))
                  }
                  className="h-12 p-2 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label>Page Navbar Text Color</Label>
                <Input
                  type="color"
                  value={pageNavbarTextColors[selectedPage]}
                  onChange={(e) =>
                    setPageNavbarTextColors((prev) => ({ ...prev, [selectedPage]: e.target.value }))
                  }
                  className="h-12 p-2 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label>Page Background Color</Label>
                <Input
                  type="color"
                  value={pageBackgrounds[selectedPage]}
                  onChange={(e) =>
                    setPageBackgrounds((prev) => ({ ...prev, [selectedPage]: e.target.value }))
                  }
                  className="h-12 p-2 rounded-xl"
                />
              </div>

              <div className="space-y-3">
                <Label>
                  Page Background Opacity: {Math.round((pageBackgroundOpacities[selectedPage] ?? fallbackOpacity) * 100)}%
                </Label>
                <Slider
                  min={0.15}
                  max={1}
                  step={0.01}
                  value={[pageBackgroundOpacities[selectedPage] ?? fallbackOpacity]}
                  onValueChange={(value) =>
                    setPageBackgroundOpacities((prev) => ({
                      ...prev,
                      [selectedPage]: value[0] ?? fallbackOpacity,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Page Text Color</Label>
                <Input
                  type="color"
                  value={pageTextColors[selectedPage]}
                  onChange={(e) =>
                    setPageTextColors((prev) => ({ ...prev, [selectedPage]: e.target.value }))
                  }
                  className="h-12 p-2 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label>Page Background Image</Label>
                <input
                  ref={pageFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onPickPageImage}
                  className="hidden"
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full flex-1"
                    onClick={() => pageFileInputRef.current?.click()}
                    disabled={!isCapsuleOwner}
                  >
                    <ImagePlus className="w-4 h-4" />
                    Set Page Image
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={clearSelectedPageImage}
                    disabled={!isCapsuleOwner}
                  >
                    Clear
                  </Button>
                </div>
              </div>

              {selectedPage === "home" && (
                <>
                  <div className="space-y-2">
                    <Label>Hero Title Color</Label>
                    <Input type="color" value={heroTitleColor} onChange={(e) => setHeroTitleColor(e.target.value)} className="h-12 p-2 rounded-xl" />
                  </div>
                  <div className="space-y-3">
                    <Label>Hero Image Brightness: {heroBrightness.toFixed(2)}x</Label>
                    <Slider
                      min={0.4}
                      max={1.8}
                      step={0.01}
                      value={[heroBrightness]}
                      onValueChange={(value) => setHeroBrightness(value[0] ?? 1)}
                    />
                  </div>
                  <div className="space-y-3">
                    <Label>Hero Overlay Opacity: {Math.round(heroImageOpacity * 100)}%</Label>
                    <Slider
                      min={0}
                      max={1}
                      step={0.01}
                      value={[heroImageOpacity]}
                      onValueChange={(value) => setHeroImageOpacity(value[0] ?? 0.62)}
                    />
                  </div>
                  <div className="space-y-3">
                    <Label>Hero Mist Strength: {Math.round(heroMistOpacity * 100)}%</Label>
                    <Slider
                      min={0}
                      max={0.9}
                      step={0.01}
                      value={[heroMistOpacity]}
                      onValueChange={(value) => setHeroMistOpacity(value[0] ?? themeDefaults.heroMist)}
                    />
                  </div>
                </>
              )}
            </div>
            </div>

            <div
              className="mt-4 pt-4 border-t sticky bottom-0"
              style={{ borderColor: `${pageNavbarColors[selectedPage]}66`, background: uiPanelTint }}
            >
              <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="rounded-full" onClick={resetDefaults}>
                <RefreshCcw className="w-4 h-4" />
                Reset Preview Defaults
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-destructive/50 text-destructive hover:text-destructive"
                onClick={() => void resetAndApplyDefaults()}
                disabled={!isCapsuleOwner || isSaving}
              >
                <RefreshCcw className="w-4 h-4" />
                Reset Everything (Apply)
              </Button>
              <Button
                type="button"
                className="rounded-full text-white"
                style={{ backgroundColor: highlightColor }}
                onClick={() => void saveCustomization()}
                disabled={!isCapsuleOwner || isSaving}
              >
                <Save className="w-4 h-4" />
                {isSaving ? "Saving..." : "Apply Changes"}
              </Button>
              </div>
            </div>

            {!isCapsuleOwner && (
              <p className="text-sm text-muted-foreground">
                Only the capsule owner can save customization changes.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
