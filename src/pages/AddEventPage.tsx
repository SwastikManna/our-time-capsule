import { useGoBack } from "@/hooks/useGoBack";
import { useCreateEvent } from "@/hooks/useEvents";
import EventForm from "@/components/EventForm";
import { toast } from "sonner";
import MemoryFormShell from "@/components/MemoryFormShell";
import { useAuth } from "@/hooks/useAuth";

export default function AddEventPage() {
  const { activeCapsule } = useAuth();
  const goBack = useGoBack(activeCapsule ? `/capsule/${activeCapsule.id}/home` : "/app/profile");
  const createEvent = useCreateEvent();

  return (
    <MemoryFormShell title="New Memory" subtitle="Capture a moment, keep it forever.">
        <EventForm
          isLoading={createEvent.isPending}
          draftStorageKey="time-capsule-new-memory-draft"
          onSubmit={({ title, description, event_date, tags, files }) => {
            createEvent.mutate(
              { event: { title, description, event_date, tags }, files },
              {
                onSuccess: () => {
                  localStorage.removeItem("time-capsule-new-memory-draft");
                  toast.success("Memory saved ♡");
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
