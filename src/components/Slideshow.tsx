import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import type { Event } from "@/hooks/useEvents";

interface SlideshowProps {
  events: Event[];
  startIndex?: number;
  onClose: () => void;
}

export default function Slideshow({ events, startIndex = 0, onClose }: SlideshowProps) {
  const [autoPlay, setAutoPlay] = useState(true);
  const [direction, setDirection] = useState(1);
  const touchStart = useRef<number | null>(null);

  // Flatten all images across events for slideshow
  const allSlides = events.flatMap((e) =>
    (e.images?.length ? e.images : [{ id: e.id, url: "", event_id: e.id }]).map((img) => ({
      ...img,
      event: e,
    }))
  );

  const [slideIndex, setSlideIndex] = useState(() => {
    let idx = 0;
    for (let i = 0; i < startIndex; i++) {
      idx += events[i]?.images?.length || 1;
    }
    return idx;
  });

  const currentSlide = allSlides[slideIndex];

  const goNext = useCallback(() => {
    setDirection(1);
    setSlideIndex((prev) => (prev + 1) % allSlides.length);
  }, [allSlides.length]);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setSlideIndex((prev) => (prev - 1 + allSlides.length) % allSlides.length);
  }, [allSlides.length]);

  // Auto-play — 8 seconds per slide
  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(goNext, 8000);
    return () => clearInterval(timer);
  }, [autoPlay, goNext]);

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
    enter: (dir: number) => ({ x: dir > 0 ? 300 : -300, opacity: 0, scale: 0.95 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -300 : 300, opacity: 0, scale: 0.95 }),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-foreground/95 backdrop-blur-xl" onClick={onClose} />

      {/* Controls */}
      <div className="absolute top-6 right-6 z-10 flex gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setAutoPlay((p) => !p)}
          aria-label={autoPlay ? "Pause slideshow" : "Play slideshow"}
          className="text-primary-foreground hover:bg-primary-foreground/10 h-10 w-10"
        >
          {autoPlay ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close slideshow"
          className="text-primary-foreground hover:bg-primary-foreground/10 h-10 w-10"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Nav arrows */}
      <Button
        variant="ghost"
        size="icon"
        onClick={goPrev}
        aria-label="Previous slide"
        className="absolute left-4 z-10 text-primary-foreground hover:bg-primary-foreground/10 h-14 w-14"
      >
        <ChevronLeft className="w-8 h-8" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={goNext}
        aria-label="Next slide"
        className="absolute right-4 z-10 text-primary-foreground hover:bg-primary-foreground/10 h-14 w-14"
      >
        <ChevronRight className="w-8 h-8" />
      </Button>

      {/* Main content — side-by-side layout */}
      <div className="relative z-10 w-full max-w-6xl mx-6 h-[80vh] flex flex-col">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={slideIndex}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full flex flex-col lg:flex-row items-center gap-6 lg:gap-10 bg-black/50 backdrop-blur-md rounded-3xl p-6 lg:p-10 border border-white/10 shadow-2xl"
          >
            {/* Image — left side */}
            <div className="flex-1 lg:flex-[1.2] h-full flex items-center justify-center min-h-0">
              {currentSlide?.url ? (
                <img
                  src={currentSlide.url}
                  alt={currentSlide.event.title}
                  className="max-h-full max-w-full object-contain rounded-2xl shadow-glow-lg"
                />
              ) : (
                <div className="h-[50vh] w-full max-w-lg romantic-gradient rounded-2xl flex items-center justify-center">
                  <span className="font-script text-5xl text-primary-foreground">♡</span>
                </div>
              )}
            </div>

            {/* Text — right side */}
            <div className="flex-1 flex flex-col justify-center lg:pr-8 text-center lg:text-left max-h-full overflow-y-auto">
              <p className="font-script text-warm-gold text-lg lg:text-xl mb-2">
                {format(new Date(currentSlide?.event.event_date), "EEEE, MMMM d, yyyy")}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-primary-foreground leading-tight mb-4"
                style={{ textShadow: "0 2px 16px rgba(0,0,0,0.3)" }}
              >
                {currentSlide?.event.title}
              </h2>
              <div className="h-0.5 w-16 bg-warm-gold/50 rounded-full mb-5 mx-auto lg:mx-0" />
              {currentSlide?.event.description && (
                <p className="text-primary-foreground/75 font-body text-base lg:text-lg leading-relaxed mb-6">
                  {currentSlide.event.description}
                </p>
              )}
              {currentSlide?.event.tags && currentSlide.event.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                  {currentSlide.event.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-3 py-1 rounded-full bg-warm-gold/20 text-warm-gold border border-warm-gold/30 font-body"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Progress dots */}
        <div className="flex gap-1.5 justify-center mt-auto pt-4">
          {allSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => { setDirection(i > slideIndex ? 1 : -1); setSlideIndex(i); }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === slideIndex ? "w-6 bg-warm-gold" : "w-1.5 bg-primary-foreground/30"
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
