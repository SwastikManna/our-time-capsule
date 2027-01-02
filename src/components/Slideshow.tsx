import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Play, Pause, Heart, Sparkles } from "lucide-react";
import { format } from "date-fns";
import type { Event } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { useCapsuleMembers } from "@/hooks/useCapsuleMembers";
import { useMood } from "@/hooks/useMood";
import { useCustomPageImage } from "@/hooks/useCustomPageImage";
import { buildVoices } from "@/lib/voices";
import EmotionChip from "@/components/EmotionChip";
import MemberAvatar from "@/components/MemberAvatar";
import groupHeroBg from "@/assets/group-hero.jpg";
import { GROUP_PRESET_THEME_BACKGROUNDS, PRESET_THEME_BACKGROUNDS } from "@/lib/presetThemeBackgrounds";
import "./Slideshow.css";

interface SlideshowProps {
  events: Event[];
  startIndex?: number;
  onClose: () => void;
}

export default function Slideshow({ events, startIndex = 0, onClose }: SlideshowProps) {
  const { activeCapsule, user } = useAuth();
  const { data: members } = useCapsuleMembers();
  const { mood } = useMood();
  const { pathname } = useLocation();
  const onTimeline = pathname.includes("/timeline");
  const homeImage = useCustomPageImage("home");
  const timelineImage = useCustomPageImage("timeline");
  const [autoPlay, setAutoPlay] = useState(true);
  const [direction, setDirection] = useState(1);
  const [voiceUserId, setVoiceUserId] = useState<string | null>(null);
  const touchStart = useRef<number | null>(null);

  const isGroup = activeCapsule?.type === "group";
  const background =
    (onTimeline ? timelineImage ?? homeImage : homeImage ?? timelineImage) ??
    (mood !== "custom"
      ? isGroup
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ??
    (isGroup ? groupHeroBg : "/capsule-hero.jpg");

  // Flatten all images across events for slideshow
  const allSlides = events.flatMap((e) =>
    (e.images?.length
      ? e.images
      : [
          {
            id: e.id,
            url: "",
            event_id: e.id,
            storage_path: "",
            created_at: e.created_at,
            caption: null,
            emotion: null,
            perspective_id: null,
            sort_order: 0,
          },
        ]
    ).map((img) => ({
      ...img,
      event: e,
    }))
  );

  const [slideIndex, setSlideIndex] = useState(() => {
    let idx = 0;
    for (let i = 0; i < startIndex; i++) {
      idx += events[i]?.images?.length || 1;
    }
    return Math.min(idx, Math.max(allSlides.length - 1, 0));
  });

  const currentSlide = allSlides[slideIndex];
  const currentVoices = useMemo(
    () => (currentSlide ? buildVoices(currentSlide.event, members, user?.id) : []),
    [currentSlide, members, user?.id]
  );
  const activeVoice =
    currentVoices.find((voice) => voice.userId === voiceUserId && voice.hasSide) ??
    currentVoices.find((voice) => voice.isCreator && voice.hasSide) ??
    currentVoices.find((voice) => voice.hasSide) ??
    null;

  const goNext = useCallback(() => {
    if (allSlides.length === 0) return;
    setDirection(1);
    setSlideIndex((prev) => (prev + 1) % allSlides.length);
  }, [allSlides.length]);

  const goPrev = useCallback(() => {
    if (allSlides.length === 0) return;
    setDirection(-1);
    setSlideIndex((prev) => (prev - 1 + allSlides.length) % allSlides.length);
  }, [allSlides.length]);

  // Auto-play — 8 seconds per slide
  useEffect(() => {
    if (!autoPlay || allSlides.length < 2) return;
    const timer = setInterval(goNext, 8000);
    return () => clearInterval(timer);
  }, [autoPlay, goNext, allSlides.length]);

  // Keyboard nav
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "Escape") onClose();
      else if (e.key === " ") {
        e.preventDefault();
        setAutoPlay((p) => !p);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, goPrev, onClose]);

  // Swipe gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const diff = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStart.current = null;
  };

  const slideVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 46 : -46, scale: 0.985 }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -34 : 34, scale: 0.985 }),
  };

  const eventDate = currentSlide ? new Date(currentSlide.event.event_date) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="otc-slide"
      role="dialog"
      aria-modal="true"
      aria-label="Memory slideshow"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <img src={background} alt="" className="otc-slide-bg" aria-hidden="true" />
      <div className="otc-slide-veil" aria-hidden="true" />

      {/* Top bar */}
      <div className="otc-slide-top">
        <div className="otc-slide-tools">
          {allSlides.length > 1 && (
            <button
              type="button"
              className="otc-slide-tool"
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? "Pause slideshow" : "Play slideshow"}
              title={autoPlay ? "Pause (Space)" : "Play (Space)"}
            >
              {autoPlay ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
          )}
          <button
            type="button"
            className="otc-slide-tool"
            onClick={onClose}
            aria-label="Close slideshow"
            title="Close (Esc)"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="otc-slide-stage">
        {allSlides.length > 1 && (
          <button
            type="button"
            className="otc-slide-nav otc-slide-nav-prev"
            onClick={goPrev}
            aria-label="Previous slide"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            key={slideIndex}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="otc-slide-card"
          >
            {/* Photo */}
            <div className="otc-slide-photo">
              {currentSlide?.url ? (
                <>
                  <img src={currentSlide.url} alt="" className="otc-slide-photo-blur" aria-hidden="true" />
                  <img
                    src={currentSlide.url}
                    alt={currentSlide.event.title}
                    className="otc-slide-photo-main"
                    draggable={false}
                  />
                </>
              ) : (
                <div className="otc-slide-photo-blank">
                  <Heart strokeWidth={1.2} aria-hidden="true" />
                </div>
              )}
              {allSlides.length > 0 && (
                <span className="otc-slide-photo-count">
                  {String(slideIndex + 1).padStart(2, "0")} <i>/</i>{" "}
                  {String(allSlides.length).padStart(2, "0")}
                </span>
              )}
            </div>

            {/* Story */}
            <div className="otc-slide-copy">
              <div className="otc-slide-meta">
                {eventDate && (
                  <p className="otc-slide-date">
                    <Sparkles aria-hidden="true" />
                    <span>{format(eventDate, "EEEE, MMMM d, yyyy")}</span>
                  </p>
                )}
                <EmotionChip emotion={currentSlide?.emotion} size="sm" />
              </div>
              <h2 className="otc-slide-title">{currentSlide?.event.title}</h2>
              <span className="otc-slide-rule" aria-hidden="true" />
              {currentSlide?.caption && (
                <p className="otc-slide-caption">{currentSlide.caption}</p>
              )}

              {currentVoices.length > 0 ? (
                <div className="otc-slide-voices">
                  <div className="otc-slide-voice-chips" role="group" aria-label="Whose side of the story">
                    {currentVoices.map((voice) => {
                      const active = activeVoice?.userId === voice.userId;
                      const own = voice.userId === user?.id;
                      return (
                        <button
                          key={voice.userId}
                          type="button"
                          className={`otc-slide-voice-chip${active ? " is-active" : ""}${
                            voice.isPending ? " is-pending" : ""
                          }`}
                          aria-pressed={active}
                          disabled={voice.isPending}
                          title={
                            voice.isPending
                              ? `${voice.name} hasn't added their side yet`
                              : `${voice.name}'s side`
                          }
                          onClick={() => {
                            if (voice.hasSide) setVoiceUserId(voice.userId);
                          }}
                        >
                          <MemberAvatar
                            person={voice.profile}
                            name={voice.name}
                            size="xs"
                            pending={voice.isPending}
                          />
                          <span>{own ? "You" : voice.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="otc-slide-voice-story">
                    {activeVoice ? (
                      <>
                        <div className="otc-slide-voice-head">
                          <span>
                            {activeVoice.isCreator
                              ? activeVoice.userId === user?.id
                                ? "Started by you"
                                : `Started by ${activeVoice.name}`
                              : activeVoice.userId === user?.id
                                ? "Your side"
                                : `${activeVoice.name}'s side`}
                          </span>
                          <EmotionChip emotion={activeVoice.emotion} size="sm" />
                        </div>
                        {activeVoice.story ? (
                          <p className="otc-slide-desc">{activeVoice.story}</p>
                        ) : (
                          <p className="otc-slide-desc">Shared a feeling, still finding the words.</p>
                        )}
                      </>
                    ) : currentSlide?.event.description ? (
                      <p className="otc-slide-desc">{currentSlide.event.description}</p>
                    ) : (
                      <p className="otc-slide-desc">No one has added their side yet.</p>
                    )}
                  </div>
                </div>
              ) : (
                currentSlide?.event.description && (
                  <p className="otc-slide-desc">{currentSlide.event.description}</p>
                )
              )}
              {currentSlide?.event.tags && currentSlide.event.tags.length > 0 && (
                <div className="otc-slide-tags">
                  {currentSlide.event.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
              {allSlides.length > 1 && (
                <p className="otc-slide-foot">
                  <Heart aria-hidden="true" />
                  <span>Use ← → to browse · Space to pause</span>
                </p>
              )}
            </div>
          </motion.article>
        </AnimatePresence>

        {allSlides.length > 1 && (
          <button
            type="button"
            className="otc-slide-nav otc-slide-nav-next"
            onClick={goNext}
            aria-label="Next slide"
          >
            <ChevronRight aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Dots */}
      {allSlides.length > 1 && (
        <div className="otc-slide-dots" aria-label="Slides">
          {allSlides.map((slide, i) => (
            <button
              key={slide.id || i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === slideIndex ? "true" : undefined}
              className={`otc-slide-dot${i === slideIndex ? " is-active" : ""}`}
              onClick={() => {
                setDirection(i > slideIndex ? 1 : -1);
                setSlideIndex(i);
              }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
