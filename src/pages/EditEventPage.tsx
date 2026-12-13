import { useParams } from "react-router-dom";
import { useGoBack } from "@/hooks/useGoBack";
import { useEvent, useUpdateEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import EventForm from "@/components/EventForm";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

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
          Edit Memory
        </h1>
        <p
          className="font-script text-lg text-center mb-8"
          style={{
            color: "var(--capsule-page-add-text, hsl(var(--foreground) / 0.82))",
            textShadow: "0 1px 6px hsl(0 0% 100% / 0.14)",
          }}
        >
          Refine this precious moment
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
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
      </motion.div>
      </div>
    </div>
  );
}
