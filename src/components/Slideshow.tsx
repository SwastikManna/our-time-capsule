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
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [autoPlay, setAutoPlay] = useState(true);
  const [direction, setDirection] = useState(1);
  const touchStart = useRef<number | null>(null);

  const event = events[currentIndex];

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

  // Auto-play
  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(goNext, 5000);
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
      <div className="absolute inset-0 bg-foreground/90 backdrop-blur-md" onClick={onClose} />

      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setAutoPlay((p) => !p)}
          className="text-primary-foreground hover:bg-primary-foreground/10"
        >
          {autoPlay ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-primary-foreground hover:bg-primary-foreground/10"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Nav arrows */}
      <Button
        variant="ghost"
        size="icon"
        onClick={goPrev}
        className="absolute left-4 z-10 text-primary-foreground hover:bg-primary-foreground/10 h-12 w-12"
      >
        <ChevronLeft className="w-8 h-8" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={goNext}
        className="absolute right-4 z-10 text-primary-foreground hover:bg-primary-foreground/10 h-12 w-12"
      >
        <ChevronRight className="w-8 h-8" />
      </Button>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-4xl mx-4 flex flex-col items-center">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={slideIndex}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full flex flex-col items-center"
          >
            {currentSlide?.url ? (
              <img
                src={currentSlide.url}
                alt={currentSlide.event.title}
                className="max-h-[65vh] max-w-full object-contain rounded-2xl shadow-glow-lg"
              />
            ) : (
              <div className="h-[40vh] w-full max-w-lg romantic-gradient rounded-2xl flex items-center justify-center">
                <span className="font-script text-3xl text-primary-foreground">♡</span>
              </div>
            )}

            <div className="mt-6 text-center">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary-foreground">
                {currentSlide?.event.title}
              </h2>
              <p className="font-script text-lg text-primary-foreground/70 mt-1">
                {format(new Date(currentSlide?.event.event_date), "MMMM d, yyyy")}
              </p>
              {currentSlide?.event.description && (
                <p className="text-primary-foreground/60 text-sm mt-3 max-w-md mx-auto line-clamp-2">
                  {currentSlide.event.description}
                </p>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Progress dots */}
        <div className="flex gap-1.5 mt-6">
          {allSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => { setDirection(i > slideIndex ? 1 : -1); setSlideIndex(i); }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === slideIndex ? "w-6 bg-primary" : "w-1.5 bg-primary-foreground/30"
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
