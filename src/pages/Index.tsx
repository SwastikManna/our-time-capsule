import { isPreviewFrame } from "@/lib/themePreview";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, CalendarDays } from "lucide-react";
import { AnimatedHourglass } from "@/components/LandingArt";
import { useEvents } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { useMood, type MoodTheme } from "@/hooks/useMood";
import MemoryTiles from "@/components/MemoryTiles";
import CalendarPanel from "@/components/CalendarPanel";
import Slideshow from "@/components/Slideshow";
import CapsuleSidebar from "@/components/CapsuleSidebar";
import CoverMemberList from "@/components/CoverMemberList";
import EventDetailModal from "@/components/EventDetailModal";
import type { Event } from "@/hooks/useEvents";
import heroBg from "@/assets/hero-bg.jpg";
import groupHeroBg from "@/assets/group-hero.jpg";
import {
  GROUP_PRESET_THEME_BACKGROUNDS,
  GROUP_PRESET_THEME_BACKGROUND_LIST,
  PRESET_THEME_BACKGROUNDS,
  PRESET_THEME_BACKGROUND_LIST,
} from "@/lib/presetThemeBackgrounds";
import "./CapsuleHero.css";
import "@/components/MemoryTiles.css";

// The couple hero picture is served from /public. If the file is missing we fall back to the bundled image.
const COUPLE_HERO_SRC = "/capsule-hero.jpg";

const coupleQuotes = [
  "Every love story is beautiful, but ours is my favorite.",
  "In all the world, there is no heart for me like yours.",
  "You are my today and all of my tomorrows.",
  "I have found the one whom my soul loves.",
  "Together is a wonderful place to be.",
];

const groupQuotes = [
  "The best stories are the ones we make together.",
  "Good times become unforgettable when the right people share them.",
  "A shared memory can outlast any single moment.",
  "Collect the nights, the laughter, and the little legends.",
  "Some friendships deserve their own universe.",
];

function getHomeBackgroundFromCapsule(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const map = raw as Record<string, unknown>;
  return typeof map.home === "string" && map.home.length > 0 ? map.home : null;
}

function getHomeTextColorFromCapsule(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const map = raw as Record<string, unknown>;
  return typeof map.home === "string" && map.home.length > 0 ? map.home : null;
}

function getHomeBrightnessFromCapsule(raw: unknown): number {
  if (!raw || typeof raw !== "object") return 1;
  const map = raw as Record<string, unknown>;
  const value = map.home;
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, 0.5), 1.5)
    : 1;
}

// Crossfades between hero artwork when the theme (and therefore the image) changes:
// the old image stays underneath while the new one fades in over ~1s, so there is
// never a flash of empty background. The fade only plays on an actual change, not on mount.
function CrossfadeHeroImage({
  src,
  className,
  style,
  width,
  height,
  onError,
}: {
  src: string;
  className?: string;
  style?: CSSProperties;
  width?: number;
  height?: number;
  onError?: () => void;
}) {
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);
  const [animate, setAnimate] = useState(false);
  const lastSrcRef = useRef(src);

  useEffect(() => {
    if (lastSrcRef.current === src) return;
    setPreviousSrc(lastSrcRef.current);
    lastSrcRef.current = src;
    setAnimate(true);
    const timer = window.setTimeout(() => {
      setPreviousSrc(null);
      setAnimate(false);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [src]);

  return (
    <>
      {previousSrc && previousSrc !== src && (
        <img
          src={previousSrc}
          className={className}
          style={style}
          width={width}
          height={height}
          alt=""
          aria-hidden="true"
        />
      )}
      <img
        key={src}
        src={src}
        className={animate ? `${className} otc-hero-img-enter` : className}
        style={style}
        width={width}
        height={height}
        alt=""
        onError={onError}
      />
    </>
  );
}

export default function Index() {
  const { data: events } = useEvents();
  const { activeCapsule } = useAuth();
  const { mood } = useMood();
  const count = events?.length ?? 0;
  const newestFirst = useMemo(
    () =>
      [...(events ?? [])].sort(
        (a, b) =>
          new Date(b.event_date).getTime() - new Date(a.event_date).getTime() ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [events],
  );
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const liveSelectedEvent = selectedEvent
    ? (events ?? []).find((item) => item.id === selectedEvent.id) ?? selectedEvent
    : null;
  const { capsuleId } = useParams<{ capsuleId: string }>();
  const openKey = `otc-capsule-open:${capsuleId ?? ""}`;
  const [showSlideshow, setShowSlideshow] = useState(false);
  // Remember that this capsule is open, so a refresh or a trip to another page doesn't send you back to the cover.
  const previewing = isPreviewFrame();
  const [entered, setEnteredState] = useState(() => {
    if (previewing) return new URLSearchParams(window.location.search).get("otcView") === "memories";
    try {
      return sessionStorage.getItem(openKey) === "1";
    } catch {
      return false;
    }
  });
  const setEntered = (value: boolean) => {
    setEnteredState(value);
    if (previewing) return;
    try {
      if (value) sessionStorage.setItem(openKey, "1");
      else sessionStorage.removeItem(openKey);
    } catch {
      /* storage can be unavailable; the capsule just won't be remembered as open */
    }
  };
  const [failedHeroSrc, setFailedHeroSrc] = useState<string | null>(null);
  const isGroupCapsule = activeCapsule?.type === "group";
  const defaultHeroImage = isGroupCapsule ? groupHeroBg : COUPLE_HERO_SRC;
  const homeCustomImage = getHomeBackgroundFromCapsule(activeCapsule?.custom_page_background_images);
  const homeCustomTextColor = getHomeTextColorFromCapsule(activeCapsule?.custom_page_text_colors);
  const isCustomMood = mood === "custom";
  // Couple capsules show each preset mood's own artwork. Twilight Reverie has no
  // preset entry, so it keeps the original hero; Custom keeps the couple's own image.
  const presetThemeImage = !isCustomMood
    ? isGroupCapsule
      ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
      : PRESET_THEME_BACKGROUNDS[mood]
    : undefined;
  // In Custom (including the Customize live preview, where mood is forced to custom),
  // fall back to the artwork of the preset this capsule was on, not always Twilight.
  const savedPresetThemeImage = isGroupCapsule
    ? GROUP_PRESET_THEME_BACKGROUNDS[activeCapsule?.theme_mood as MoodTheme]
    : PRESET_THEME_BACKGROUNDS[activeCapsule?.theme_mood as MoodTheme];
  const heroImage = isCustomMood
    ? homeCustomImage || activeCapsule?.hero_image_url || savedPresetThemeImage || defaultHeroImage
    : presetThemeImage ?? defaultHeroImage;
  const heroSrc =
    failedHeroSrc === heroImage ? (isGroupCapsule ? groupHeroBg : heroBg) : heroImage;
  const handleHeroError = () => setFailedHeroSrc(heroImage);

  // Preload the preset artwork up front so switching themes never flickers.
  useEffect(() => {
    (isGroupCapsule ? GROUP_PRESET_THEME_BACKGROUND_LIST : PRESET_THEME_BACKGROUND_LIST).forEach(
      (presetSrc) => {
        const img = new Image();
        img.src = presetSrc;
      }
    );
  }, [isGroupCapsule]);
  const heroBrightness = isCustomMood
    ? Math.min(Math.max(activeCapsule?.custom_hero_brightness ?? 1, 0.4), 1.8)
    : 1;
  const homePageBrightness = isCustomMood
    ? getHomeBrightnessFromCapsule(activeCapsule?.custom_page_background_brightness)
    : 1;
  const heroFilterBrightness = heroBrightness * homePageBrightness;
  const heroOverlayOpacity = isCustomMood
    ? Math.min(Math.max(activeCapsule?.custom_hero_overlay_opacity ?? (isGroupCapsule ? 0.62 : 0.3), 0), 1)
    : isGroupCapsule
      ? 0.62
      : 0.3;
  const heroMistOpacity = isCustomMood
    ? Math.min(Math.max(activeCapsule?.custom_hero_mist_opacity ?? 0.2, 0), 1)
    : 0.2;
  const heroTitleColor = isCustomMood
    ? activeCapsule?.custom_hero_title_color ?? "hsl(var(--primary-foreground))"
    : "hsl(var(--primary-foreground))";
  const heroSubtitleColor = isCustomMood
    ? homeCustomTextColor ?? activeCapsule?.custom_text_color ?? "hsl(var(--primary-foreground))"
    : "hsl(var(--primary-foreground))";

  const quoteSource = isGroupCapsule ? groupQuotes : coupleQuotes;
  const quote = useMemo(
    () => quoteSource[Math.floor(Math.random() * quoteSource.length)],
    [quoteSource]
  );
  const heroTitle = activeCapsule?.name ?? (isGroupCapsule ? "Shared Time Capsule" : "Our Time Capsule");
  const titleWords = heroTitle.trim().split(/\s+/);
  const scriptWord = titleWords[titleWords.length - 1];
  const topLine = titleWords.slice(0, -1).join(" ");
  const customTitleStyle = isCustomMood
    ? { color: heroTitleColor, WebkitTextFillColor: heroTitleColor, background: "none" }
    : undefined;
  const customQuoteStyle = isCustomMood ? { color: heroSubtitleColor } : undefined;
  const enterLabel = isGroupCapsule ? "Enter Shared Memories" : "Enter Our Memories";

  // Hero / landing view
  if (!entered) {
    return (
      <div className="otc-hero">
        {/* Background image */}
        <CrossfadeHeroImage
          src={heroSrc}
          className="otc-hero-img"
          style={{ filter: `brightness(${heroFilterBrightness})` }}
          width={1933}
          height={814}
          onError={handleHeroError}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, rgba(10, 10, 18, ${Math.min(heroOverlayOpacity + 0.18, 1)}), rgba(10, 10, 18, ${Math.max(heroOverlayOpacity - 0.06, 0)}), rgba(10, 10, 18, ${Math.max(heroOverlayOpacity - 0.3, 0)}))`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 42%, rgba(10, 10, 18, 0.7) 100%)",
            opacity: heroMistOpacity,
          }}
        />

        <CoverMemberList />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="otc-hero-content"
        >
          <motion.span
            className="otc-hero-glass"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            aria-hidden="true"
          >
            <svg className="otc-hero-orbit" viewBox="0 0 100 56">
              <ellipse cx="50" cy="28" rx="48" ry="20" />
              <circle cx="96" cy="22" r="2.2" />
            </svg>
            <AnimatedHourglass />
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="otc-hero-title"
            aria-label={heroTitle}
          >
            {topLine && (
              <span className="otc-hero-top" style={customTitleStyle} aria-hidden="true">
                {topLine}
              </span>
            )}
            <span className="otc-hero-script-wrap" aria-hidden="true">
              <span className="otc-hero-script" style={customTitleStyle}>
                {scriptWord}
              </span>
              <svg className="otc-hero-swash" viewBox="0 0 640 120">
                <defs>
                  <linearGradient id="otc-hero-swash-grad" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#ffe7b3" stopOpacity="0" />
                    <stop offset="0.25" stopColor="#ffe7b3" />
                    <stop offset="1" stopColor="#f2a44e" />
                  </linearGradient>
                </defs>
                <path d="M 8 52 C 60 8, 150 16, 130 58 C 118 84, 62 80, 96 46" />
                <path d="M 96 46 C 200 112, 430 116, 610 70" />
                <path
                  className="otc-hero-star"
                  d="M 624 52 L 628 66 L 642 70 L 628 74 L 624 88 L 620 74 L 606 70 L 620 66 Z"
                />
              </svg>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="otc-hero-quote"
            style={customQuoteStyle}
          >
            <span>&ldquo;{quote}&rdquo;</span>
          </motion.p>

          {count > 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="otc-hero-count"
              style={customQuoteStyle}
            >
              <Sparkles className="w-4 h-4 text-warm-gold" />
              {count} {count === 1 ? "memory" : "memories"} waiting inside
            </motion.p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            <button type="button" className="otc-hero-cta" onClick={() => setEntered(true)}>
              {enterLabel} <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // Inner home view: the same sunset as the cover, with the memories laid out as neat tiles.
  return (
    <div className="otc-home">
      <CrossfadeHeroImage
        src={heroSrc}
        className="otc-home-bg"
        style={{ filter: `brightness(${heroFilterBrightness})` }}
        onError={handleHeroError}
      />
      <div className="otc-home-shade" aria-hidden="true" />

      <div className="otc-home-layout">
        <CapsuleSidebar
          capsuleBase={activeCapsule ? `/capsule/${activeCapsule.id}` : "/app/profile"}
          isGroup={isGroupCapsule}
          canSurprise={count > 0}
          onSlideshow={() => setShowSlideshow(true)}
          onSurprise={() => {
            if (!events || events.length === 0) return;
            setSelectedEvent(events[Math.floor(Math.random() * events.length)]);
          }}
        />
        <MemoryTiles
          events={events ?? []}
          addTo={activeCapsule ? `/capsule/${activeCapsule.id}/add` : "/app/profile"}
          isGroup={isGroupCapsule}
          onOpen={(event) => setSelectedEvent(event)}
          onExit={() => {
            setEntered(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
        <motion.aside
          className="otc-home-calendar"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Memory calendar"
        >
          <p className="otc-cal-head-title">
            <CalendarDays aria-hidden="true" /> Calendar
          </p>
          <CalendarPanel events={events ?? []} onOpen={setSelectedEvent} />
        </motion.aside>
      </div>

      {showSlideshow && newestFirst.length > 0 && (
        <Slideshow events={newestFirst} onClose={() => setShowSlideshow(false)} />
      )}

      <AnimatePresence>
        {liveSelectedEvent && (
          <EventDetailModal event={liveSelectedEvent} onClose={() => setSelectedEvent(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
