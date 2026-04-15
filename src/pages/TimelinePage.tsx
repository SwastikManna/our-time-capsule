import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ChevronLeft, ChevronRight, Play, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useEvents, useDeleteEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import Slideshow from "@/components/Slideshow";
import type { Event } from "@/hooks/useEvents";

function getTimelineBackgroundImage(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const map = raw as Record<string, unknown>;
  return typeof map.timeline === "string" && map.timeline.length > 0 ? map.timeline : null;
}

export default function TimelinePage() {
  const { data: events, isLoading } = useEvents();
  const { activeCapsule } = useAuth();
  const deleteEvent = useDeleteEvent();
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const [showSlideshow, setShowSlideshow] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  const sortedEvents = events ?? [];
  const activeEvent = sortedEvents[activeIndex] ?? null;
  const progress = sortedEvents.length > 1 ? ((activeIndex) / (sortedEvents.length - 1)) * 100 : 100;
  const pageTitle = activeCapsule?.type === "group" ? "Shared Timeline" : "Our Timeline";

  // Reset image index on event change
  useEffect(() => { setImageIndex(0); }, [activeIndex]);

  // Auto-center active dot
  useEffect(() => {
    if (!timelineRef.current) return;
    const dot = timelineRef.current.querySelector(`[data-dot="${activeIndex}"]`) as HTMLElement;
    if (dot) {
      dot.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeIndex]);

  const goTo = useCallback((idx: number) => {
    if (idx >= 0 && idx < sortedEvents.length) setActiveIndex(idx);
  }, [sortedEvents.length]);

  const handleDelete = (id: string) => {
    if (confirm("Delete this memory?")) {
      deleteEvent.mutate(id, {
        onSuccess: () => {
          toast.success("Memory deleted");
          if (activeIndex >= sortedEvents.length - 1) setActiveIndex(Math.max(0, activeIndex - 1));
        },
      });
    }
  };

  if (isLoading) {
    return (
        <div className="container mx-auto px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-10 text-center">{pageTitle}</h1>
        <LoadingSkeleton variant="timeline" />
      </div>
    );
  }

  if (!sortedEvents.length) {
    return (
      <div className="text-center py-20 space-y-4">
        <Heart className="w-12 h-12 text-muted-foreground mx-auto" />
        <p className="text-muted-foreground">No memories yet. Create your first one!</p>
        <Button asChild variant="romantic"><Link to={activeCapsule ? `/capsule/${activeCapsule.id}/add` : "/app/capsules"}>Add Memory</Link></Button>
      </div>
    );
  }

  const coverImage = activeEvent?.images?.[imageIndex]?.url ?? activeEvent?.images?.[0]?.url;
  const customTimelineBg = getTimelineBackgroundImage(activeCapsule?.custom_page_background_images);
  const bgImage = customTimelineBg ?? activeEvent?.images?.[0]?.url;
  const hasCustomTimelineBg = Boolean(customTimelineBg);
  const timelineBgFilter = hasCustomTimelineBg
    ? "scale(1.03) blur(4px) brightness(0.88)"
    : "scale(1.1) blur(18px) brightness(0.5)";

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] overflow-hidden select-none timeline-theme-shell custom-page-timeline">
      {/* ── Blurred cinematic background ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={bgImage ?? "empty"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2 }}
          className="absolute inset-0 z-0"
        >
          {bgImage ? (
            <>
              <img
                src={bgImage}
                alt=""
                className="w-full h-full object-cover"
                style={{ filter: timelineBgFilter }}
              />
              <div
                className="absolute inset-0 timeline-theme-colorwash"
                style={hasCustomTimelineBg ? { opacity: 0.22 } : undefined}
              />
            </>
          ) : (
            <div className="w-full h-full timeline-theme-bg" />
          )}
          <div
            className="absolute inset-0 timeline-theme-scrim"
            style={hasCustomTimelineBg ? { opacity: 0.35 } : undefined}
          />
        </motion.div>
      </AnimatePresence>

      {/* ── Floating particles ── */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-warm-gold/20"
            style={{
              width: 4 + Math.random() * 6,
              height: 4 + Math.random() * 6,
              left: `${10 + Math.random() * 80}%`,
              top: `${10 + Math.random() * 80}%`,
            }}
            animate={{
              y: [0, -40, 0],
              opacity: [0.2, 0.6, 0.2],
            }}
            transition={{
              duration: 5 + Math.random() * 4,
              repeat: Infinity,
              delay: i * 0.8,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* ── Progress bar ── */}
      <div className="absolute top-0 left-0 right-0 z-20">
        <Progress value={progress} className="h-1 rounded-none bg-muted/20 [&>div]:bg-warm-gold" />
      </div>

      {/* ── Main cinematic content ── */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 pt-4 pb-2">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-primary-foreground drop-shadow-lg">
            {pageTitle}
          </h1>
          <div className="flex items-center gap-2">
            <span className="text-xs text-primary-foreground/60 font-body">
              {activeIndex + 1} / {sortedEvents.length}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSlideshow(true)}
              className="text-primary-foreground/80 hover:text-primary-foreground gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Slideshow
            </Button>
          </div>
        </div>

        {/* Split-screen: Image left, details right */}
        <div className="flex-1 flex flex-col lg:flex-row gap-4 px-4 sm:px-6 pb-4 min-h-0">
          {/* LEFT — Image display */}
          <div className="relative flex-1 lg:flex-[1.3] rounded-2xl overflow-hidden min-h-[200px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeEvent?.id}-${imageIndex}`}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0"
              >
                {coverImage ? (
                  <motion.img
                    src={coverImage}
                    alt={activeEvent?.title}
                    className="w-full h-full object-cover rounded-2xl"
                    animate={{ scale: [1, 1.06] }}
                    transition={{ duration: 12, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
                  />
                ) : (
                  <div className="w-full h-full romantic-gradient flex items-center justify-center rounded-2xl">
                    <span className="font-script text-5xl text-primary-foreground">♡</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Image overlay gradient */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-foreground/30 via-transparent to-transparent pointer-events-none" />

            {/* Image carousel dots */}
            {activeEvent && activeEvent.images?.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                {activeEvent.images.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setImageIndex(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                      idx === imageIndex
                        ? "bg-warm-gold scale-125 shadow-glow"
                        : "bg-primary-foreground/40 hover:bg-primary-foreground/60"
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Image nav arrows */}
            {activeEvent && activeEvent.images?.length > 1 && (
              <>
                <button
                  onClick={() => setImageIndex(i => (i > 0 ? i - 1 : activeEvent.images.length - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-foreground/30 backdrop-blur flex items-center justify-center text-primary-foreground/80 hover:bg-foreground/50 transition z-10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setImageIndex(i => (i < activeEvent.images.length - 1 ? i + 1 : 0))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-foreground/30 backdrop-blur flex items-center justify-center text-primary-foreground/80 hover:bg-foreground/50 transition z-10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* RIGHT — Glassmorphism detail panel */}
          <AnimatePresence mode="wait">
            {activeEvent && (
              <motion.div
                key={activeEvent.id}
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                className="flex-1 lg:max-w-md flex flex-col rounded-2xl cinematic-glass p-6 sm:p-8 overflow-y-auto"
              >
                {/* Date label */}
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="font-script text-warm-gold text-sm tracking-wide mb-1"
                >
                  {format(new Date(activeEvent.event_date), "EEEE, MMMM d, yyyy")}
                </motion.p>

                {/* Title */}
                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="font-display text-2xl sm:text-3xl font-bold text-primary-foreground mb-4 leading-tight"
                  style={{ textShadow: "0 2px 12px rgba(0,0,0,0.3)" }}
                >
                  {activeEvent.title}
                </motion.h2>

                {/* Heartbeat divider */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.35, duration: 0.6 }}
                  className="h-0.5 w-16 bg-warm-gold/60 rounded-full mb-4 origin-left"
                />

                {/* Description */}
                {activeEvent.description && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-primary-foreground/80 font-body text-sm leading-relaxed mb-6 flex-1"
                  >
                    {activeEvent.description}
                  </motion.p>
                )}

                {/* Tags */}
                {activeEvent.tags && activeEvent.tags.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="flex flex-wrap gap-2 mb-6"
                  >
                    {activeEvent.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-3 py-1 rounded-full bg-warm-gold/20 text-warm-gold border border-warm-gold/30 font-body"
                      >
                        {tag}
                      </span>
                    ))}
                  </motion.div>
                )}

                {/* Actions */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.55 }}
                  className="flex gap-3 mt-auto pt-4"
                >
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/12 border border-primary-foreground/10"
                  >
                    <Link to={activeCapsule ? `/capsule/${activeCapsule.id}/edit/${activeEvent.id}` : "/app/capsules"}>
                      <Edit2 className="w-4 h-4 mr-1.5" /> Edit
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(activeEvent.id)}
                    className="border border-destructive/35 bg-destructive/12 text-destructive-foreground hover:bg-destructive/22 hover:text-destructive-foreground shadow-[0_0_0_1px_hsl(var(--destructive)/0.08)]"
                  >
                    <Trash2 className="w-4 h-4 mr-1.5" /> Delete
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Horizontal timeline bar ── */}
        <div
          className="relative px-4 sm:px-8 pb-6 pt-4 bg-gradient-to-t from-foreground/80 via-foreground/50 to-transparent rounded-t-2xl timeline-bar-bg"
          style={
            hasCustomTimelineBg
              ? {
                  background:
                    "linear-gradient(to top, rgba(12, 10, 16, 0.78), rgba(12, 10, 16, 0.42), rgba(12, 10, 16, 0.08), transparent)",
                }
              : undefined
          }
        >
          {/* Nav arrows */}
          <button
            onClick={() => goTo(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-foreground/20 backdrop-blur flex items-center justify-center text-primary-foreground/70 hover:bg-foreground/40 disabled:opacity-20 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => goTo(activeIndex + 1)}
            disabled={activeIndex === sortedEvents.length - 1}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-foreground/20 backdrop-blur flex items-center justify-center text-primary-foreground/70 hover:bg-foreground/40 disabled:opacity-20 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div
            ref={timelineRef}
            className="overflow-x-auto romantic-scrollbar scroll-smooth"
          >
            <div className="relative flex items-center min-w-max px-8 py-4">
              {/* The line */}
              <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-px bg-primary-foreground/20" />

              {/* Progress fill */}
              <div
                className="absolute left-8 top-1/2 -translate-y-1/2 h-px bg-warm-gold/60 transition-all duration-700 ease-out"
                style={{
                  width: sortedEvents.length > 1
                    ? `${(activeIndex / (sortedEvents.length - 1)) * 100}%`
                    : "100%",
                  maxWidth: "calc(100% - 4rem)",
                }}
              />

              {/* Dots */}
              <div className="relative flex items-center gap-12 sm:gap-16">
                {sortedEvents.map((event, i) => {
                  const isActive = i === activeIndex;
                  const distance = Math.abs(i - activeIndex);
                  const opacity = isActive ? 1 : distance <= 2 ? 0.6 : 0.25;

                  return (
                    <button
                      key={event.id}
                      data-dot={i}
                      onClick={() => goTo(i)}
                      className="relative flex flex-col items-center gap-2 group"
                      style={{ opacity }}
                    >
                      {/* Dot */}
                      <motion.div
                        animate={{
                          scale: isActive ? 1.8 : 1,
                          boxShadow: isActive
                            ? "0 0 20px hsl(38 80% 58% / 0.7), 0 0 40px hsl(38 80% 58% / 0.35), 0 0 60px hsl(38 80% 58% / 0.15)"
                            : "none",
                        }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className={`w-4 h-4 rounded-full border-2 transition-colors duration-300 ${
                          isActive
                            ? "bg-warm-gold border-warm-gold"
                            : "bg-primary-foreground/30 border-primary-foreground/40 group-hover:bg-primary-foreground/50"
                        }`}
                      />
                      {/* Pulse ring on active */}
                      {isActive && (
                        <motion.div
                          className="absolute top-0 w-4 h-4 rounded-full border-2 border-warm-gold/50"
                          animate={{ scale: [1, 2.2], opacity: [0.6, 0] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                        />
                      )}
                      {/* Label */}
                      <span
                        className={`font-body whitespace-nowrap transition-all duration-300 ${
                          isActive ? "text-warm-gold font-extrabold text-sm drop-shadow-[0_0_8px_hsl(38_80%_58%/0.5)]" : "text-primary-foreground/50 text-[10px]"
                        }`}
                      >
                        {format(new Date(event.event_date), "MMM d")}
                      </span>
                      {isActive && (
                        <motion.span
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs text-primary-foreground/70 font-body font-semibold max-w-[100px] truncate"
                        >
                          {event.title}
                        </motion.span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Slideshow ── */}
      <AnimatePresence>
        {showSlideshow && sortedEvents.length > 0 && (
          <Slideshow events={sortedEvents} startIndex={activeIndex} onClose={() => setShowSlideshow(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
