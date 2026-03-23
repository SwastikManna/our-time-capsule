import { useNavigate } from "react-router-dom";
import { useCreateEvent } from "@/hooks/useEvents";
import EventForm from "@/components/EventForm";
import { toast } from "sonner";

export default function AddEventPage() {
  const navigate = useNavigate();
  const createEvent = useCreateEvent();

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-gradient-romantic mb-8 text-center">
        New Memory
      </h1>
      <EventForm
        isLoading={createEvent.isPending}
        onSubmit={({ title, description, event_date, tags, files }) => {
          createEvent.mutate(
            { event: { title, description, event_date, tags }, files },
            {
              onSuccess: () => {
                toast.success("Memory saved ♡");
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
