import { useNavigate } from "react-router-dom";
import { useCreateEvent } from "@/hooks/useEvents";
import EventForm from "@/components/EventForm";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function AddEventPage() {
  const navigate = useNavigate();
  const createEvent = useCreateEvent();

  return (
    <div className="container mx-auto px-4 py-10 relative floral-bg-warm floral-vignette page-theme-bg min-h-[calc(100vh-3.5rem)]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-gradient-romantic mb-2 text-center">
          New Memory
        </h1>
        <p className="font-script text-lg text-muted-foreground text-center mb-8">
          Capture a moment worth remembering
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <EventForm
          isLoading={createEvent.isPending}
          draftStorageKey="time-capsule-new-memory-draft"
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
      </motion.div>
    </div>
  );
}
