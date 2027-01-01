import { Link, useParams } from "react-router-dom";
import { useGoBack } from "@/hooks/useGoBack";
import { useEvent, useUpdateEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import MemoryFormShell from "@/components/MemoryFormShell";
import MemoryJourney from "@/components/MemoryJourney";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const { activeCapsule } = useAuth();
  const capsuleBase = activeCapsule ? `/capsule/${activeCapsule.id}` : "/app/profile";
  const goBack = useGoBack(activeCapsule ? `${capsuleBase}/timeline` : "/app/profile");
  const { data: event, isLoading, isError } = useEvent(id);
  const updateEvent = useUpdateEvent();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Heart className="w-8 h-8 text-primary animate-heartbeat" />
      </div>
    );
  }

  if (isError || !event) {
    return (
      <MemoryFormShell title="Memory Not Found" subtitle="This memory may have been deleted or belongs to another capsule.">
        <div className="otc-form-card flex flex-col items-center gap-4 text-center">
          <Heart className="w-10 h-10 text-primary" strokeWidth={1.3} aria-hidden="true" />
          <p className="text-sm opacity-80">We couldn&apos;t load this memory.</p>
          <Link
            to={`${capsuleBase}/timeline`}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Back to Timeline
          </Link>
        </div>
      </MemoryFormShell>
    );
  }

  return (
    <MemoryFormShell title="Edit Memory" subtitle="Refine this precious moment.">
      <MemoryJourney
        initialData={event}
        isLoading={updateEvent.isPending}
        onSubmit={({ title, description, event_date, tags, newImages, existingImages, removedImageIds }) => {
          updateEvent.mutate(
            {
              id: event.id,
              event: { title, description, event_date, tags },
              newFiles: newImages,
              existingImages,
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
