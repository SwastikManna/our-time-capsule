import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Tag, Edit2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Event } from "@/hooks/useEvents";
import { format } from "date-fns";

interface EventCardProps {
  event: Event;
  onDelete?: (id: string) => void;
  index?: number;
}

export default function EventCard({ event, onDelete, index = 0 }: EventCardProps) {
  const coverImage = event.images?.[0]?.url;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className="bg-card rounded-2xl shadow-card overflow-hidden group hover:shadow-elevated transition-shadow duration-300"
    >
      {coverImage && (
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={coverImage}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      )}
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <Calendar className="w-3.5 h-3.5" />
          <span>{format(new Date(event.event_date), "MMMM d, yyyy")}</span>
        </div>
        <h3 className="font-display text-lg font-semibold text-foreground leading-tight">
          {event.title}
        </h3>
        {event.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
        )}
        {event.tags && event.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="rounded-full text-xs px-2.5">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button asChild variant="ghost" size="sm">
            <Link to={`/edit/${event.id}`}>
              <Edit2 className="w-3.5 h-3.5" /> Edit
            </Link>
          </Button>
          {onDelete && (
            <Button variant="ghost" size="sm" onClick={() => onDelete(event.id)} className="text-destructive hover:text-destructive">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
