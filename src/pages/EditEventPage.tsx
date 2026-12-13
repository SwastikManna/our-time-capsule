import { useParams } from "react-router-dom";
import { useGoBack } from "@/hooks/useGoBack";
import { useEvent, useUpdateEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import EventForm from "@/components/EventForm";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import MemoryFormShell from "@/components/MemoryFormShell";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const { activeCapsule } = useAuth();
  const goBack = useGoBack(activeCapsule ? `/capsule/${activeCapsule.id}/timeline` : "/app/profile");
  const { data: event, isLoading } = useEvent(id);
  const updateEvent = useUpdateEvent();

  if (isLoading || !event) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Heart className="w-8 h-8 text-primary animate-heartbeat" />
      </div>
    );
  }

  return (
    <MemoryFormShell title="Edit Memory" subtitle="Refine this precious moment.">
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
                  goBack();
                },
                onError: (err) => toast.error(err.message),
              }
            );
          }}
        />
    </MemoryFormShell>
  );
}
