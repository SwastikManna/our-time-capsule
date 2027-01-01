import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Calendar, Tag, Pencil, Trash2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteEvent, type Event } from "@/hooks/useEvents";
import EmotionChip from "@/components/EmotionChip";

interface EventDetailModalProps {
  event: Event;
  onClose: () => void;
}

export default function EventDetailModal({ event, onClose }: EventDetailModalProps) {
  const { activeCapsule } = useAuth();
  const deleteEvent = useDeleteEvent();
  const [imageIndex, setImageIndex] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const images = event.images ?? [];
  const safeImageIndex = Math.min(imageIndex, Math.max(images.length - 1, 0));
  const activeImage = images[safeImageIndex];

  useEffect(() => {
    setImageIndex(0);
    setConfirmDelete(false);
  }, [event.id]);

  useEffect(() => {
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== "Escape") return;
      if (confirmDelete) setConfirmDelete(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelete, onClose]);

  const onDelete = () => {
    deleteEvent.mutate(event.id, {
      onSuccess: () => {
        toast.success("Memory deleted");
        onClose();
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete memory"),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-foreground/50 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto glass-card-strong rounded-3xl"
      >
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close memory"
          className="absolute top-3 right-3 z-20 rounded-full bg-card/80 backdrop-blur"
        >
          <X className="w-4 h-4" />
        </Button>

        {/* Image carousel */}
        {images.length > 0 && (
          <div className="relative aspect-[16/10] overflow-hidden rounded-t-3xl">
            <AnimatePresence mode="wait">
              <motion.img
                key={safeImageIndex}
                src={images[safeImageIndex].url}
                alt={event.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-card/60 backdrop-blur rounded-full"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-card/60 backdrop-blur rounded-full"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>

                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Photo ${i + 1}`}
                      onClick={() => setImageIndex(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === safeImageIndex ? "w-5 bg-primary-foreground" : "w-1.5 bg-primary-foreground/50"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-4">
          <AnimatePresence mode="wait" initial={false}>
            {(activeImage?.caption || activeImage?.emotion) && (
              <motion.div
                key={`${event.id}-${safeImageIndex}-${activeImage?.id ?? "photo"}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="rounded-2xl border border-border/50 bg-secondary/30 p-3.5 space-y-2"
              >
                <EmotionChip emotion={activeImage?.emotion} size="sm" />
                {activeImage?.caption && (
                  <p className="text-sm italic leading-relaxed text-foreground/85 whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {activeImage.caption}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Calendar className="w-4 h-4" />
            <span className="font-script text-base">
              {format(new Date(event.event_date), "MMMM d, yyyy")}
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            {event.title}
          </h2>

          {event.description && (
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {event.description}
            </p>
          )}

          {event.tags && event.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {event.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full px-3 gap-1">
                  <Tag className="w-3 h-3" />
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {activeCapsule && (
            <div className="border-t border-border/40 pt-4">
              {confirmDelete ? (
                <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-3 space-y-3">
                  <p className="text-sm font-medium text-red-200">
                    Delete “{event.title}” and its photos for everyone? This cannot be undone.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="bg-red-600 text-white hover:bg-red-600/90"
                      onClick={onDelete}
                      disabled={deleteEvent.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleteEvent.isPending ? "Deleting..." : "Delete memory"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleteEvent.isPending}
                    >
                      Keep memory
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link to={`/capsule/${activeCapsule.id}/edit/${event.id}`}>
                      <Pencil className="w-4 h-4" /> Edit memory
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/capsule/${activeCapsule.id}/timeline`}>
                      <Clock className="w-4 h-4" /> Open timeline
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-red-300 hover:bg-red-500/15 hover:text-red-200"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
