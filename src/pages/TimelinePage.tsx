import { motion } from "framer-motion";
import { Calendar, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEvents, useDeleteEvent } from "@/hooks/useEvents";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { Edit2, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function TimelinePage() {
  const { data: events, isLoading } = useEvents();
  const deleteEvent = useDeleteEvent();

  const handleDelete = (id: string) => {
    if (confirm("Delete this memory?")) {
      deleteEvent.mutate(id, {
        onSuccess: () => toast.success("Memory deleted"),
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Heart className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }

  if (!events?.length) {
    return (
      <div className="text-center py-20 space-y-4">
        <Heart className="w-12 h-12 text-muted-foreground mx-auto" />
        <p className="text-muted-foreground">No memories yet. Create your first one!</p>
        <Button asChild variant="romantic">
          <Link to="/add">Add Memory</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-10 text-center">
        Our Timeline
      </h1>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

        <div className="space-y-8">
          {events.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="relative pl-16"
            >
              {/* Timeline dot */}
              <div className="absolute left-4 top-4 w-5 h-5 rounded-full bg-primary border-4 border-background shadow-soft" />

              <div className="bg-card rounded-2xl shadow-card p-5 space-y-3 hover:shadow-elevated transition-shadow">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  {format(new Date(event.event_date), "MMMM d, yyyy")}
                </div>
                <h3 className="font-display text-lg font-semibold">{event.title}</h3>
                {event.description && (
                  <p className="text-sm text-muted-foreground">{event.description}</p>
                )}
                {event.images?.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {event.images.map((img) => (
                      <img
                        key={img.id}
                        src={img.url}
                        alt=""
                        className="h-20 w-20 rounded-xl object-cover flex-shrink-0"
                      />
                    ))}
                  </div>
                )}
                {event.tags && event.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {event.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="rounded-full text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/edit/${event.id}`}>
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </Link>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(event.id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
