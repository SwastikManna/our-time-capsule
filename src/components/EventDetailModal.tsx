import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Tag,
  Pencil,
  Trash2,
  Clock,
  BellRing,
  PenLine,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteEvent, useNudgeMembers, type Event } from "@/hooks/useEvents";
import { useCapsuleMembers } from "@/hooks/useCapsuleMembers";
import { canManageMemory } from "@/lib/memoryPermissions";
import { buildVoices, findOwnVoice, type Voice } from "@/lib/voices";
import EmotionChip from "@/components/EmotionChip";
import MemberAvatar from "@/components/MemberAvatar";
import PerspectiveComposer from "@/components/PerspectiveComposer";

interface EventDetailModalProps {
  event: Event;
  onClose: () => void;
}

export default function EventDetailModal({ event, onClose }: EventDetailModalProps) {
  const { activeCapsule, user, isCapsuleAdmin } = useAuth();
  const { data: members } = useCapsuleMembers();
  const deleteEvent = useDeleteEvent();
  const nudgeMembers = useNudgeMembers();
  const [imageIndex, setImageIndex] = useState(0);
  const [voiceUserId, setVoiceUserId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const images = event.images ?? [];
  const safeImageIndex = Math.min(imageIndex, Math.max(images.length - 1, 0));
  const activeImage = images[safeImageIndex];

  const voices = useMemo(() => buildVoices(event, members, user?.id), [event, members, user?.id]);
  const ownVoice = findOwnVoice(voices, user?.id);
  const ownPerspective = ownVoice?.perspective ?? null;
  const selectedVoice = voices.find((voice) => voice.userId === voiceUserId) ?? voices[0] ?? null;
  const pendingOthers = voices.filter((voice) => voice.isPending && voice.userId !== user?.id);
  const canManage = canManageMemory(event, user?.id, isCapsuleAdmin);

  useEffect(() => {
    setImageIndex(0);
    setVoiceUserId(null);
    setComposerOpen(false);
    setConfirmDelete(false);
  }, [event.id]);

  useEffect(() => {
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== "Escape") return;
      if (composerOpen) return;
      if (confirmDelete) setConfirmDelete(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [composerOpen, confirmDelete, onClose]);

  const onDelete = () => {
    deleteEvent.mutate(event.id, {
      onSuccess: () => {
        toast.success("Memory deleted");
        onClose();
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete memory"),
    });
  };

  const handleVoiceClick = (voice: Voice) => {
    setVoiceUserId(voice.userId);
    if (voice.isPending && voice.userId === user?.id) setComposerOpen(true);
  };

  const handleNudge = () => {
    if (!activeCapsule || pendingOthers.length === 0) return;
    nudgeMembers.mutate(
      {
        capsuleId: activeCapsule.id,
        eventId: event.id,
        userIds: pendingOthers.map((voice) => voice.userId),
      },
      {
        onSuccess: () =>
          toast.success(`Nudged ${pendingOthers.map((voice) => voice.name).join(", ")} ♡`),
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Could not send a nudge"),
      }
    );
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div className="absolute inset-0 bg-foreground/50 backdrop-blur-sm" />

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto glass-card-strong rounded-3xl"
        >
          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close memory"
            className="absolute top-3 right-3 z-20 rounded-full bg-card/80 backdrop-blur"
          >
            <X className="w-4 h-4" />
          </Button>

          {/* Image carousel */}
          {images.length > 0 && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-t-3xl">
              <AnimatePresence mode="wait">
                <motion.img
                  key={safeImageIndex}
                  src={images[safeImageIndex].url}
                  alt={event.title}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>

              {images.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-card/60 backdrop-blur rounded-full"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-card/60 backdrop-blur rounded-full"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>

                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Photo ${i + 1}`}
                        onClick={() => setImageIndex(i)}
                        className={`h-1.5 rounded-full transition-all ${
                          i === safeImageIndex ? "w-5 bg-primary-foreground" : "w-1.5 bg-primary-foreground/50"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Content */}
          <div className="p-6 sm:p-8 space-y-4">
            <AnimatePresence mode="wait" initial={false}>
              {(activeImage?.caption || activeImage?.emotion) && (
                <motion.div
                  key={`${event.id}-${safeImageIndex}-${activeImage?.id ?? "photo"}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-2xl border border-border/50 bg-secondary/30 p-3.5 space-y-2"
                >
                  <EmotionChip emotion={activeImage?.emotion} size="sm" />
                  {activeImage?.caption && (
                    <p className="text-sm italic leading-relaxed text-foreground/85 whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {activeImage.caption}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="w-4 h-4" />
              <span className="font-script text-base">
                {format(new Date(event.event_date), "MMMM d, yyyy")}
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              {event.title}
            </h2>

            {voices.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div
                    className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-1"
                    role="group"
                    aria-label="Voices in this memory"
                  >
                    {voices.map((voice) => {
                      const active = selectedVoice?.userId === voice.userId;
                      const own = voice.userId === user?.id;
                      return (
                        <button
                          key={voice.userId}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleVoiceClick(voice)}
                          title={
                            voice.isCreator
                              ? `${voice.name} started this memory`
                              : voice.isPending
                                ? own
                                  ? "Add your side"
                                  : `${voice.name} hasn't added their side yet`
                                : `${voice.name}'s side`
                          }
                          className={`flex-none inline-flex items-center gap-1.5 max-w-[10rem] rounded-full border px-2 py-1 text-xs font-semibold transition-colors ${
                            active
                              ? "border-primary bg-primary/15 text-foreground"
                              : "border-border/60 text-muted-foreground hover:border-primary/60 hover:text-foreground"
                          } ${voice.isPending ? "border-dashed" : ""}`}
                        >
                          <MemberAvatar
                            person={voice.profile}
                            name={voice.name}
                            size="xs"
                            pending={voice.isPending}
                          />
                          <span className="truncate">{own ? "You" : voice.name}</span>
                          {voice.isCreator && <Star className="w-3 h-3 flex-none text-primary" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  {pendingOthers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleNudge}
                      disabled={nudgeMembers.isPending}
                      className="flex-none inline-flex items-center gap-1 rounded-full border border-border/60 px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:border-primary/60 hover:text-foreground disabled:opacity-50"
                      title={`Nudge ${pendingOthers.map((voice) => voice.name).join(", ")} to add their side`}
                    >
                      <BellRing className="w-3.5 h-3.5" aria-hidden="true" /> Nudge
                    </button>
                  )}
                </div>

                {selectedVoice && (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={selectedVoice.userId}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.22 }}
                      className="rounded-2xl border border-border/50 bg-secondary/30 p-3.5 space-y-2"
                    >
                      {selectedVoice.hasSide ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary/90">
                              {selectedVoice.isCreator
                                ? selectedVoice.userId === user?.id
                                  ? "Started by you"
                                  : `Started by ${selectedVoice.name}`
                                : selectedVoice.userId === user?.id
                                  ? "Your side"
                                  : `${selectedVoice.name}'s side`}
                            </span>
                            <EmotionChip emotion={selectedVoice.emotion} size="sm" />
                          </div>
                          {selectedVoice.story ? (
                            <p className="text-sm italic leading-relaxed text-foreground/85 whitespace-pre-wrap [overflow-wrap:anywhere]">
                              {selectedVoice.story}
                            </p>
                          ) : (
                            <p className="text-sm italic text-muted-foreground">
                              Shared a feeling, still finding the words.
                            </p>
                          )}
                        </>
                      ) : selectedVoice.userId === user?.id ? (
                        <div className="space-y-2">
                          <p className="text-sm italic text-muted-foreground">
                            How did this day feel for you? Your side is still waiting.
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setComposerOpen(true)}
                            className="rounded-full"
                          >
                            <PenLine className="w-3.5 h-3.5" /> Add your side
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm italic text-muted-foreground">
                          {selectedVoice.name} hasn&apos;t added their side yet.
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            )}

            {!selectedVoice && event.description && (
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {event.description}
              </p>
            )}

            {event.tags && event.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {event.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="rounded-full px-3 gap-1">
                    <Tag className="w-3 h-3" />
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {activeCapsule && (
              <div className="border-t border-border/40 pt-4">
                {confirmDelete ? (
                  <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-3 space-y-3">
                    <p className="text-sm font-medium text-red-200">
                      Delete “{event.title}”, everyone&apos;s sides of the story and all its photos for
                      everyone? This cannot be undone.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="bg-red-600 text-white hover:bg-red-600/90"
                        onClick={onDelete}
                        disabled={deleteEvent.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                        {deleteEvent.isPending ? "Deleting..." : "Delete memory"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleteEvent.isPending}
                      >
                        Keep memory
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && (
                      <Button asChild size="sm" variant="secondary">
                        <Link to={`/capsule/${activeCapsule.id}/edit/${event.id}`}>
                          <Pencil className="w-4 h-4" /> Edit memory
                        </Link>
                      </Button>
                    )}
                    {ownVoice && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setComposerOpen(true)}
                      >
                        <PenLine className="w-4 h-4" />
                        {ownVoice.hasSide ? "Edit your side" : "Add your side"}
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/capsule/${activeCapsule.id}/timeline?memory=${event.id}`}>
                        <Clock className="w-4 h-4" /> Open timeline
                      </Link>
                    </Button>
                    {canManage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-red-300 hover:bg-red-500/15 hover:text-red-200"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 className="w-4 h-4" /> Delete
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {composerOpen && ownVoice && (
          <PerspectiveComposer
            key={`${event.id}-${ownVoice.userId}`}
            event={event}
            perspectiveId={ownPerspective?.id ?? null}
            initialEmotion={ownVoice.emotion}
            initialStory={ownVoice.story}
            onClose={() => setComposerOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
