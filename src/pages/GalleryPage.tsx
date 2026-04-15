import { useState } from "react";
import { Heart, Play, Edit2, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useEvents, useDeleteEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { toast } from "sonner";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import EventDetailModal from "@/components/EventDetailModal";
import Slideshow from "@/components/Slideshow";
import TagFilter, { useTagFilter } from "@/components/TagFilter";
import type { Event } from "@/hooks/useEvents";

export default function GalleryPage() {
  const { data: events, isLoading } = useEvents();
  const { activeCapsule } = useAuth();
  const deleteEvent = useDeleteEvent();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showSlideshow, setShowSlideshow] = useState(false);

  const { allTags, selectedTags, setSelectedTags, filteredEvents } = useTagFilter(events);
  const displayEvents = filteredEvents ?? [];
  const isGroupCapsule = activeCapsule?.type === "group";
  const pageTitle = isGroupCapsule ? "Shared Gallery" : "Memory Gallery";
  const pageSubtitle = isGroupCapsule ? "Your capsule's shared collection" : "Our beautiful collection";

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this memory?")) {
      deleteEvent.mutate(id, { onSuccess: () => toast.success("Memory deleted") });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-10 text-center">{pageTitle}</h1>
        <LoadingSkeleton variant="gallery" />
      </div>
    );
  }

  if (!events?.length) {
    return (
      <div className="text-center py-20 space-y-4">
        <Heart className="w-12 h-12 text-muted-foreground mx-auto" />
        <p className="text-muted-foreground">No memories yet.</p>
        <Button asChild variant="romantic"><Link to={activeCapsule ? `/capsule/${activeCapsule.id}/add` : "/app/capsules"}>Add Memory</Link></Button>
      </div>
    );
  }

  // Pinterest-style columns - responsive
  const colCount = 3;
  const columns: Event[][] = Array.from({ length: colCount }, () => []);
  displayEvents.forEach((event, i) => {
    columns[i % colCount].push(event);
  });

  return (
    <div className="min-h-[calc(100vh-3.5rem)] relative floral-bg-lavender floral-vignette page-theme-bg gallery-theme-bg custom-page-gallery">
      <div className="container mx-auto px-4 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold mt-1"
            style={{
              color: "var(--capsule-page-gallery-text, hsl(var(--foreground) / 0.98))",
              textShadow: "0 1px 8px hsl(0 0% 100% / 0.18)",
            }}
          >
            {pageTitle}
          </h1>
          <p
            className="font-script text-lg mt-1"
            style={{
              color: "var(--capsule-page-gallery-text, hsl(var(--foreground) / 0.88))",
              textShadow: "0 1px 6px hsl(0 0% 100% / 0.14)",
            }}
          >
            {pageSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TagFilter allTags={allTags} selectedTags={selectedTags} onTagsChange={setSelectedTags} />
          <Button variant="romantic" size="sm" onClick={() => setShowSlideshow(true)} className="gap-1.5 rounded-full">
            <Play className="w-3.5 h-3.5" /> Slideshow
          </Button>
        </div>
      </div>

      {displayEvents.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <Heart className="w-10 h-10 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">No memories match your filters</p>
          <Button variant="outline" size="sm" onClick={() => setSelectedTags([])}>Clear filters</Button>
        </div>
      ) : (
        <div className="flex gap-4 sm:gap-5">
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="flex-1 space-y-4 sm:space-y-5">
              {col.map((event, i) => {
                const coverImage = event.images?.[0]?.url;
                const hasMultiple = (event.images?.length ?? 0) > 1;

                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-30px" }}
                    transition={{ delay: colIdx * 0.1 + i * 0.08, duration: 0.5 }}
                    whileHover={{ y: -4 }}
                    className="glass-card-strong rounded-2xl overflow-hidden cursor-pointer glow-hover group"
                    onClick={() => setSelectedEvent(event)}
                  >
                    {coverImage && (
                      <div className="relative overflow-hidden">
                        <img
                          src={coverImage}
                          alt={event.title}
                          className="w-full object-cover group-hover:scale-105 transition-transform duration-700"
                          style={{ aspectRatio: `${3 + (i % 2)}/${3}` }}
                          loading="lazy"
                        />
                        {hasMultiple && (
                          <div className="absolute top-2 right-2 bg-foreground/40 text-primary-foreground text-xs px-2 py-0.5 rounded-full backdrop-blur">
                            {event.images.length}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="p-4 space-y-2">
                      <p className="font-script text-xs text-muted-foreground">
                        {format(new Date(event.event_date), "MMMM d, yyyy")}
                      </p>
                      <h3 className="font-display text-base font-semibold leading-tight">{event.title}</h3>
                      {event.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{event.description}</p>
                      )}
                      {event.tags && event.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {event.tags.map((tag) => (
                            <Badge key={tag} variant="secondary" className="rounded-full text-[10px] px-2">{tag}</Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-1 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button asChild variant="ghost" size="sm" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
                          <Link to={activeCapsule ? `/capsule/${activeCapsule.id}/edit/${event.id}` : "/app/capsules"}><Edit2 className="w-3 h-3" /></Link>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={(e: React.MouseEvent) => handleDelete(event.id, e)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedEvent && <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {showSlideshow && displayEvents.length > 0 && <Slideshow events={displayEvents} onClose={() => setShowSlideshow(false)} />}
      </AnimatePresence>
      </div>
    </div>
  );
}
