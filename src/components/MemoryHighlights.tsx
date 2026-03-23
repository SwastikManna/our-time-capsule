import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, Star, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import type { Event } from "@/hooks/useEvents";

interface MemoryHighlightsProps {
  events: Event[];
  onEventClick: (event: Event) => void;
}

export default function MemoryHighlights({ events, onEventClick }: MemoryHighlightsProps) {
  const [surprise, setSurprise] = useState<Event | null>(null);

  const eventsWithImages = useMemo(
    () => events.filter((e) => e.images?.length > 0),
    [events]
  );

  const randomMemory = () => {
    if (events.length === 0) return;
    const random = events[Math.floor(Math.random() * events.length)];
    setSurprise(random);
  };

  if (events.length === 0) return null;

  return (
    <div className="space-y-6">
      {/* Surprise me */}
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Star className="w-5 h-5 text-warm-gold" />
          Memory Highlights
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={randomMemory}
          className="rounded-full gap-1.5 glow-hover"
        >
          <Shuffle className="w-3.5 h-3.5" /> Surprise me
        </Button>
      </div>

      {/* Surprise result */}
      <AnimatePresence mode="wait">
        {surprise && (
          <motion.div
            key={surprise.id}
            initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, scale: 0.9, rotateY: 10 }}
            transition={{ type: "spring", damping: 20 }}
            className="glass-card-strong rounded-2xl overflow-hidden cursor-pointer glow-hover"
            onClick={() => onEventClick(surprise)}
          >
            <div className="flex flex-col sm:flex-row">
              {surprise.images?.[0]?.url && (
                <img
                  src={surprise.images[0].url}
                  alt={surprise.title}
                  className="w-full sm:w-48 h-40 sm:h-auto object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-5 flex-1 space-y-2">
                <p className="font-script text-sm text-muted-foreground">
                  {format(new Date(surprise.event_date), "MMMM d, yyyy")}
                </p>
                <h4 className="font-display text-lg font-semibold">{surprise.title}</h4>
                {surprise.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{surprise.description}</p>
                )}
                {surprise.tags && surprise.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {surprise.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="rounded-full text-xs">{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Featured row — events with most images */}
      {eventsWithImages.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-2 romantic-scrollbar">
          {eventsWithImages.slice(0, 6).map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.05, y: -4 }}
              className="min-w-[140px] cursor-pointer flex-shrink-0"
              onClick={() => onEventClick(event)}
            >
              <div className="rounded-xl overflow-hidden shadow-card hover:shadow-glow transition-shadow">
                <img
                  src={event.images[0].url}
                  alt={event.title}
                  className="w-full h-24 object-cover"
                  loading="lazy"
                />
                <div className="p-2 bg-card">
                  <p className="text-xs font-medium truncate">{event.title}</p>
                  <p className="text-[10px] text-muted-foreground font-script">
                    {format(new Date(event.event_date), "MMM yyyy")}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
