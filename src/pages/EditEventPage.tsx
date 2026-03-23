import { useNavigate, useParams } from "react-router-dom";
import { useEvent, useUpdateEvent } from "@/hooks/useEvents";
import EventForm from "@/components/EventForm";
import { Heart } from "lucide-react";
import { toast } from "sonner";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: event, isLoading } = useEvent(id);
  const updateEvent = useUpdateEvent();

  if (isLoading || !event) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Heart className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-8 text-center">
        Edit Memory
      </h1>
      <EventForm
        initialData={event}
        isLoading={updateEvent.isPending}
        onSubmit={({ title, description, event_date, tags, files, removedImageIds }) => {
          updateEvent.mutate(
            {
              id: event.id,
              event: { title, description, event_date, tags },
              newFiles: files,
              removedImageIds,
            },
            {
              onSuccess: () => {
                toast.success("Memory updated ♡");
                navigate("/timeline");
              },
              onError: (err) => toast.error(err.message),
            }
          );
        }}
      />
    </div>
  );
}
