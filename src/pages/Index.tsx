import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Clock, LayoutGrid, Plus, Sparkles, ArrowRight, ArrowDown, Users } from "lucide-react";
import { AnimatedHourglass } from "@/components/LandingArt";
import { useEvents } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { useMood } from "@/hooks/useMood";
import MemoryHighlights from "@/components/MemoryHighlights";
import EventDetailModal from "@/components/EventDetailModal";
import type { Event } from "@/hooks/useEvents";
import heroBg from "@/assets/hero-bg.jpg";
import groupHeroBg from "@/assets/group-hero.jpg";
import "./CapsuleHero.css";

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

export default function Index() {
  const { data: events } = useEvents();
  const { activeCapsule } = useAuth();
  const { mood } = useMood();
  const count = events?.length ?? 0;
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [entered, setEntered] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);
  const isGroupCapsule = activeCapsule?.type === "group";
  const defaultHeroImage = isGroupCapsule ? groupHeroBg : COUPLE_HERO_SRC;
  const homeCustomImage = getHomeBackgroundFromCapsule(activeCapsule?.custom_page_background_images);
  const homeCustomTextColor = getHomeTextColorFromCapsule(activeCapsule?.custom_page_text_colors);
  const isCustomMood = mood === "custom";
  const heroImage = isCustomMood
    ? homeCustomImage || activeCapsule?.hero_image_url || defaultHeroImage
    : defaultHeroImage;
  const heroSrc = heroFailed ? (isGroupCapsule ? groupHeroBg : heroBg) : heroImage;
  const heroBrightness = isCustomMood
    ? Math.min(Math.max(activeCapsule?.custom_hero_brightness ?? 1, 0.4), 1.8)
    : 1;
  const heroOverlayOpacity = isCustomMood
    ? Math.min(Math.max(activeCapsule?.custom_hero_overlay_opacity ?? 0.62, 0), 1)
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
  const welcomeTitle = isGroupCapsule ? `Welcome to ${activeCapsule?.name ?? "your capsule"}` : "Welcome Back";
  const description = isGroupCapsule
    ? "Your shared memories live here. Add moments, invite your people, and relive the best chapters together."
    : "Your memories are safe here. Explore, add, and relive your beautiful moments together.";
  const HeroIcon = isGroupCapsule ? Users : Heart;

  // Hero / landing view
  if (!entered) {
    return (
      <div className="otc-hero">
        {/* Background image */}
        <img
          src={heroSrc}
          alt=""
          className="otc-hero-img"
          style={{ filter: `brightness(${heroBrightness})` }}
          width={1933}
          height={814}
          onError={() => setHeroFailed(true)}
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

        <button
          type="button"
          className="otc-hero-scroll"
          onClick={() => setEntered(true)}
          aria-label={enterLabel}
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Inner home view
  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-12 relative overflow-hidden floral-bg-romantic floral-vignette page-theme-bg custom-page-home">
      {/* Decorative gradient orbs */}
      <div className="floral-glow top-20 left-10 w-72 h-72 bg-primary/10" />
      <div className="floral-glow bottom-20 right-10 w-64 h-64 bg-lavender/20" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="container mx-auto max-w-4xl space-y-12 relative z-10"
      >
        {/* Welcome section */}
        <div className="text-center space-y-4">
          <HeroIcon className="w-10 h-10 text-primary fill-primary mx-auto animate-heartbeat" style={{ filter: "drop-shadow(0 0 12px hsl(var(--primary) / 0.4))" }} />
          <h1
            className="font-display text-3xl sm:text-5xl font-bold"
            style={{
              color: "hsl(var(--foreground) / 0.98)",
              textShadow: "0 1px 8px hsl(0 0% 100% / 0.16)",
            }}
          >
            {welcomeTitle}
          </h1>
          <p
            className="font-script text-xl"
            style={{
              color: "hsl(var(--foreground) / 0.82)",
              textShadow: "0 1px 6px hsl(0 0% 100% / 0.12)",
            }}
          >
            "{quote}"
          </p>
          <p className="text-muted-foreground max-w-md mx-auto">
            {description}
          </p>
        </div>
        {/* Quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              to: activeCapsule ? `/capsule/${activeCapsule.id}/add` : "/app/profile",
              icon: Plus,
              label: isGroupCapsule ? "Add Shared Memory" : "Add Memory",
              desc: isGroupCapsule ? "Capture a new chapter together" : "Capture a new moment",
              variant: "romantic" as const,
            },
            {
              to: activeCapsule ? `/capsule/${activeCapsule.id}/timeline` : "/app/profile",
              icon: Clock,
              label: isGroupCapsule ? "Shared Timeline" : "Timeline",
              desc: isGroupCapsule ? "See your group's story unfold" : "Journey through time",
              variant: "outline" as const,
            },
            {
              to: activeCapsule ? `/capsule/${activeCapsule.id}/gallery` : "/app/profile",
              icon: LayoutGrid,
              label: isGroupCapsule ? "Shared Gallery" : "Gallery",
              desc: isGroupCapsule ? "Browse the capsule collection" : "Browse all memories",
              variant: "outline" as const,
            },
          ].map((item, i) => (
            <motion.div
              key={item.to}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
            >
              <Link to={item.to}>
                <div className="glass-card-strong rounded-2xl p-6 text-center space-y-3 glow-hover cursor-pointer h-full">
                  <item.icon className="w-8 h-8 text-primary mx-auto" />
                  <h3 className="font-display text-lg font-semibold">{item.label}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Memory highlights */}
        {events && events.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <MemoryHighlights
              events={events}
              onEventClick={(event) => setSelectedEvent(event)}
            />
          </motion.div>
        )}
      </motion.div>

      <AnimatePresence>
        {selectedEvent && (
          <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
