import { useNavigate } from "react-router-dom";
import { useCreateEvent } from "@/hooks/useEvents";
import EventForm from "@/components/EventForm";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";

export default function AddEventPage() {
  const navigate = useNavigate();
  const { activeCapsule } = useAuth();
  const createEvent = useCreateEvent();

  return (
    <div className="min-h-[calc(100vh-3.5rem)] relative floral-bg-warm floral-vignette page-theme-bg custom-page-add">
      <div className="container mx-auto px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1
          className="font-display text-3xl sm:text-4xl font-bold mb-2 text-center"
          style={{
            color: "var(--capsule-page-add-text, hsl(var(--foreground) / 0.98))",
            textShadow: "0 1px 8px hsl(0 0% 100% / 0.18)",
          }}
        >
          New Memory
        </h1>
        <p
          className="font-script text-lg text-center mb-8"
          style={{
            color: "var(--capsule-page-add-text, hsl(var(--foreground) / 0.82))",
            textShadow: "0 1px 6px hsl(0 0% 100% / 0.14)",
          }}
        >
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
                  navigate(activeCapsule ? `/capsule/${activeCapsule.id}/timeline` : "/app/capsules");
                },
                onError: (err) => toast.error(err.message),
              }
            );
          }}
        />
      </motion.div>
      </div>
    </div>
  );
}
