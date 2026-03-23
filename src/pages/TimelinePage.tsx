import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEvents, useDeleteEvent } from "@/hooks/useEvents";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { Edit2, Trash2, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AnimatePresence } from "framer-motion";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import EventDetailModal from "@/components/EventDetailModal";
import Slideshow from "@/components/Slideshow";
import type { Event } from "@/hooks/useEvents";

export default function TimelinePage() {
  const { data: events, isLoading } = useEvents();
  const deleteEvent = useDeleteEvent();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showSlideshow, setShowSlideshow] = useState(false);
  const [slideshowStart, setSlideshowStart] = useState(0);

  const handleDelete = (id: string) => {
    if (confirm("Delete this memory?")) {
      deleteEvent.mutate(id, { onSuccess: () => toast.success("Memory deleted") });
    }
  };

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-10 text-center">Our Timeline</h1>
        <LoadingSkeleton variant="timeline" />
      </div>
    );
  }

  if (!events?.length) {
    return (
      <div className="text-center py-20 space-y-4">
        <Heart className="w-12 h-12 text-muted-foreground mx-auto" />
        <p className="text-muted-foreground">No memories yet. Create your first one!</p>
        <Button asChild variant="romantic"><Link to="/add">Add Memory</Link></Button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] py-10">
      <div className="container mx-auto px-4 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-gradient-romantic">Our Timeline</h1>
            <p className="font-script text-lg text-muted-foreground mt-1">A journey through our memories</p>
          </div>
          <Button
            variant="romantic"
            onClick={() => { setSlideshowStart(0); setShowSlideshow(true); }}
            className="gap-2"
          >
            <Play className="w-4 h-4" /> Slideshow
          </Button>
        </div>
      </div>

      {/* Horizontal Cascade Timeline */}
      <div className="relative group">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => scroll("left")}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-card/80 backdrop-blur shadow-card opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => scroll("right")}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-card/80 backdrop-blur shadow-card opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>

        <div
          ref={scrollRef}
          className="flex gap-6 overflow-x-auto px-8 pb-6 pt-2 romantic-scrollbar scroll-smooth"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {events.map((event, i) => (
            <CascadeCard
              key={event.id}
              event={event}
              index={i}
              onDelete={handleDelete}
              onClick={() => setSelectedEvent(event)}
              onSlideshow={() => { setSlideshowStart(i); setShowSlideshow(true); }}
            />
          ))}
        </div>
      </div>

      {/* Vertical timeline below */}
      <div className="container mx-auto px-4 mt-16 max-w-3xl">
        <h2 className="font-display text-2xl font-semibold text-foreground mb-8 text-center">
          <span className="font-script text-primary">Every moment</span> matters
        </h2>

        <div className="relative">
          <div className="absolute left-6 top-0 bottom-0 w-0.5 romantic-gradient rounded-full" />

          <div className="space-y-8">
            {events.map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.05, duration: 0.5 }}
                className="relative pl-16"
              >
                <div className="absolute left-[14px] top-5 w-5 h-5 rounded-full bg-primary shadow-glow border-4 border-background" />

                <div
                  className="glass-card-strong rounded-2xl p-5 space-y-3 cursor-pointer glow-hover"
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="font-script text-sm">{format(new Date(event.event_date), "MMMM d, yyyy")}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold">{event.title}</h3>
                  {event.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                  )}
                  {event.images?.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {event.images.slice(0, 4).map((img) => (
                        <img key={img.id} src={img.url} alt="" className="h-16 w-16 rounded-xl object-cover flex-shrink-0" />
                      ))}
                      {event.images.length > 4 && (
                        <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center text-sm text-muted-foreground flex-shrink-0">
                          +{event.images.length - 4}
                        </div>
                      )}
                    </div>
                  )}
                  {event.tags && event.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {event.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="rounded-full text-xs">{tag}</Badge>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button asChild variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/edit/${event.id}`}><Edit2 className="w-3.5 h-3.5" /> Edit</Link>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleDelete(event.id); }} className="text-destructive hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
        )}
      </AnimatePresence>

      {/* Slideshow */}
      <AnimatePresence>
        {showSlideshow && events && (
          <Slideshow events={events} startIndex={slideshowStart} onClose={() => setShowSlideshow(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function CascadeCard({
  event,
  index,
  onDelete,
  onClick,
  onSlideshow,
}: {
  event: Event;
  index: number;
  onDelete: (id: string) => void;
  onClick: () => void;
  onSlideshow: () => void;
}) {
  const coverImage = event.images?.[0]?.url;
  const isEven = index % 2 === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: isEven ? 30 : -30, scale: 0.9 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08, type: "spring", stiffness: 200 }}
      whileHover={{ y: -8, scale: 1.03 }}
      className={`min-w-[280px] sm:min-w-[320px] flex-shrink-0 cursor-pointer ${isEven ? "mt-0" : "mt-12"}`}
      style={{ scrollSnapAlign: "start" }}
      onClick={onClick}
    >
      <div className="glass-card-strong rounded-2xl overflow-hidden shadow-card hover:shadow-glow-lg transition-all duration-500">
        {coverImage ? (
          <div className="relative aspect-[3/2] overflow-hidden">
            <img src={coverImage} alt={event.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <h3 className="font-display text-lg font-bold text-primary-foreground drop-shadow-lg">
                {event.title}
              </h3>
              <p className="font-script text-sm text-primary-foreground/80">
                {format(new Date(event.event_date), "MMM d, yyyy")}
              </p>
            </div>
            {event.images.length > 1 && (
              <div className="absolute top-2 right-2 bg-foreground/40 text-primary-foreground text-xs px-2 py-0.5 rounded-full backdrop-blur">
                {event.images.length} photos
              </div>
            )}
          </div>
        ) : (
          <div className="aspect-[3/2] romantic-gradient flex items-center justify-center">
            <div className="text-center">
              <span className="font-script text-3xl text-primary-foreground">♡</span>
              <h3 className="font-display text-lg font-bold text-primary-foreground mt-2">{event.title}</h3>
              <p className="font-script text-sm text-primary-foreground/80">
                {format(new Date(event.event_date), "MMM d, yyyy")}
              </p>
            </div>
          </div>
        )}
        <div className="p-4 space-y-2">
          {event.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">{event.description}</p>
          )}
          {event.tags && event.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {event.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full text-[10px] px-2">{tag}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
