import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useEvents, useDeleteEvent } from "@/hooks/useEvents";
import EventCard from "@/components/EventCard";
import { toast } from "sonner";

export default function GalleryPage() {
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
        <p className="text-muted-foreground">No memories yet.</p>
        <Button asChild variant="romantic">
          <Link to="/add">Add Memory</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-10 text-center">
        Memory Gallery
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event, i) => (
          <EventCard key={event.id} event={event} onDelete={handleDelete} index={i} />
        ))}
      </div>
    </div>
  );
}
