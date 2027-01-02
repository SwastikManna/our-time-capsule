import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Heart,
  PenLine,
  Play,
  Trash2,
} from "lucide-react";
import { useEvents, useDeleteEvent, useNudgeMembers } from "@/hooks/useEvents";
import { useCapsuleMembers } from "@/hooks/useCapsuleMembers";
import { useAuth } from "@/hooks/useAuth";
import { useMood } from "@/hooks/useMood";
import { canManageMemory } from "@/lib/memoryPermissions";
import { buildVoices, findOwnVoice, type Voice } from "@/lib/voices";
import {
  GROUP_PRESET_THEME_BACKGROUNDS,
  PRESET_THEME_BACKGROUNDS,
} from "@/lib/presetThemeBackgrounds";
import { format } from "date-fns";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import Slideshow from "@/components/Slideshow";
import EmotionChip from "@/components/EmotionChip";
import MemberAvatar from "@/components/MemberAvatar";
import PerspectiveComposer from "@/components/PerspectiveComposer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import groupHeroBg from "@/assets/group-hero.jpg";
import "./TimelinePage.css";

const COUPLE_BG = "/capsule-hero.jpg";

function getTimelineBackgroundImage(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const map = raw as Record<string, unknown>;
  return typeof map.timeline === "string" && map.timeline.length > 0 ? map.timeline : null;
}

function Star({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="currentColor" />
    </svg>
  );
}

/** The sunset behind the page, the same one the capsule cover uses (or the capsule's own timeline picture). */
function TimelineShell({ background, children }: { background: string; children: ReactNode }) {
  return (
    <div className="otc-tl">
      <img src={background} alt="" className="otc-tl-bg" />
      <div className="otc-tl-shade" aria-hidden="true" />
      {children}
    </div>
  );
}

export default function TimelinePage() {
  const { data: events, isLoading } = useEvents();
  const { activeCapsule, user, isCapsuleAdmin } = useAuth();
  const { data: members } = useCapsuleMembers();
  const { mood } = useMood();
  const deleteEvent = useDeleteEvent();
  const nudgeMembers = useNudgeMembers();
  const [searchParams] = useSearchParams();
  const memoryParam = searchParams.get("memory");
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const [voiceUserId, setVoiceUserId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [showSlideshow, setShowSlideshow] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const appliedMemoryRef = useRef<string | null>(null);

  const sortedEvents = events ?? [];
  const activeEvent = sortedEvents[activeIndex] ?? null;
  const voices = useMemo(
    () => (activeEvent ? buildVoices(activeEvent, members, user?.id) : []),
    [activeEvent, members, user?.id]
  );
  const ownVoice = findOwnVoice(voices, user?.id);
  const ownPerspective = ownVoice?.perspective ?? null;
  const selectedVoice = voices.find((voice) => voice.userId === voiceUserId) ?? voices[0] ?? null;
  const pendingOthers = voices.filter((voice) => voice.isPending && voice.userId !== user?.id);
  const canManage = activeEvent ? canManageMemory(activeEvent, user?.id, isCapsuleAdmin) : false;
  const isGroup = activeCapsule?.type === "group";
  const pageTitle = isGroup ? "Shared Timeline" : "Our Timeline";
  // Custom artwork only shows in Custom; preset moods use their own artwork, everything else the original sunset.
  const background =
    (mood === "custom" ? getTimelineBackgroundImage(activeCapsule?.custom_page_background_images) : null) ??
    (mood !== "custom"
      ? isGroup
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ??
    (isGroup ? groupHeroBg : COUPLE_BG);
  const capsuleBase = activeCapsule ? `/capsule/${activeCapsule.id}` : "/app/profile";

  // Open the memory a notification points to (?memory=<eventId>) once.
  useEffect(() => {
    if (!memoryParam || !events?.length || appliedMemoryRef.current === memoryParam) return;
    const idx = events.findIndex((event) => event.id === memoryParam);
    if (idx >= 0) {
      appliedMemoryRef.current = memoryParam;
      setActiveIndex(idx);
    }
  }, [memoryParam, events]);

  // Start each memory on its first photo and first voice.
  useEffect(() => {
    setImageIndex(0);
    setVoiceUserId(null);
    setComposerOpen(false);
  }, [activeIndex]);

  // Keep the chosen memory centred in the strip.
  useEffect(() => {
    const dot = stripRef.current?.querySelector(`[data-dot="${activeIndex}"]`) as HTMLElement | null;
    dot?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activeIndex]);

  const goTo = useCallback(
    (idx: number) => {
      if (idx >= 0 && idx < sortedEvents.length) setActiveIndex(idx);
    },
    [sortedEvents.length],
  );

  // Left and right arrow keys move between memories (unless you're typing or in an overlay).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (showSlideshow || composerOpen) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (event.key === "ArrowLeft") goTo(activeIndex - 1);
      if (event.key === "ArrowRight") goTo(activeIndex + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, composerOpen, goTo, showSlideshow]);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteEvent.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast.success("Memory deleted");
        if (activeIndex >= sortedEvents.length - 1) setActiveIndex(Math.max(0, activeIndex - 1));
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete memory"),
    });
  };

  const handleNudge = () => {
    if (!activeEvent || !activeCapsule || pendingOthers.length === 0) return;
    nudgeMembers.mutate(
      {
        capsuleId: activeCapsule.id,
        eventId: activeEvent.id,
        userIds: pendingOthers.map((voice) => voice.userId),
      },
      {
        onSuccess: () => toast.success(`Nudged ${pendingOthers.map((voice) => voice.name).join(", ")} ♡`),
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Could not send a nudge"),
      }
    );
  };

  const handleVoiceClick = (voice: Voice) => {
    setVoiceUserId(voice.userId);
    if (voice.isPending && voice.userId === user?.id) setComposerOpen(true);
  };

  // "View All Memories" opens the capsule's home with every memory laid out as tiles.
  const rememberOpen = () => {
    if (!activeCapsule) return;
    try {
      sessionStorage.setItem(`otc-capsule-open:${activeCapsule.id}`, "1");
    } catch {
      /* storage can be unavailable; home just opens on the cover */
    }
  };

  if (isLoading) {
    return (
      <TimelineShell background={background}>
        <div className="otc-tl-scroll">
          <div className="otc-tl-head">
            <h1>{pageTitle}</h1>
          </div>
          <LoadingSkeleton variant="timeline" />
        </div>
      </TimelineShell>
    );
  }

  if (!sortedEvents.length) {
    return (
      <TimelineShell background={background}>
        <div className="otc-tl-empty">
          <Heart className="h-10 w-10" strokeWidth={1.3} aria-hidden="true" />
          <p>No memories yet. Create your first one!</p>
          <Link to={`${capsuleBase}/add`} className="otc-tl-pill otc-tl-pill-gold">
            Add Memory
          </Link>
        </div>
      </TimelineShell>
    );
  }

  const photos = activeEvent?.images ?? [];
  const activePhoto = photos[imageIndex] ?? photos[0];
  const coverImage = activePhoto?.url;
  const fill = sortedEvents.length > 1 ? (activeIndex / (sortedEvents.length - 1)) * 100 : 100;

  return (
    <TimelineShell background={background}>
      <div className="otc-tl-scroll">
        {/* Title */}
        <header className="otc-tl-head">
          <Star className="otc-tl-head-star" />
          <div className="otc-tl-head-text">
            <div className="otc-tl-head-row">
              <h1>{pageTitle}</h1>
              <span className="otc-tl-rule" aria-hidden="true" />
              <span className="otc-tl-count">
                {activeIndex + 1} / {sortedEvents.length}
              </span>
              <button type="button" className="otc-tl-pill" onClick={() => setShowSlideshow(true)}>
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> Slideshow
              </button>
            </div>
            <p>A journey through the moments that matter.</p>
          </div>
        </header>

        {/* Photo and details */}
        <div className="otc-tl-main">
          <section className="otc-tl-stage-frame" aria-label="Memory photos">
            <div className="otc-tl-stage">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeEvent?.id}-${imageIndex}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  className="otc-tl-photo"
                >
                  {coverImage ? (
                    <>
                      {/* A blurred copy fills the frame so photos of any shape show whole, with no empty bars. */}
                      <img src={coverImage} alt="" className="otc-tl-photo-blur" aria-hidden="true" />
                      <img src={coverImage} alt={activeEvent?.title} className="otc-tl-photo-main" />
                    </>
                  ) : (
                    <div className="otc-tl-photo-blank">
                      <Heart strokeWidth={1.2} aria-hidden="true" />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="otc-tl-arrow otc-tl-arrow-left"
                    aria-label="Previous photo"
                    onClick={() => setImageIndex((i) => (i > 0 ? i - 1 : photos.length - 1))}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    className="otc-tl-arrow otc-tl-arrow-right"
                    aria-label="Next photo"
                    onClick={() => setImageIndex((i) => (i < photos.length - 1 ? i + 1 : 0))}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <div className="otc-tl-dots">
                    {photos.map((photo, idx) => (
                      <button
                        key={photo.id}
                        type="button"
                        aria-label={`Photo ${idx + 1}`}
                        aria-current={idx === imageIndex}
                        className={idx === imageIndex ? "is-on" : undefined}
                        onClick={() => setImageIndex(idx)}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          <AnimatePresence mode="wait">
            {activeEvent && (
              <motion.aside
                key={activeEvent.id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                className="otc-tl-detail"
              >
                <p className="otc-tl-date">
                  <Star className="otc-tl-date-star" />
                  <span>{format(new Date(activeEvent.event_date), "MMM d, yyyy")}</span>
                  <i aria-hidden="true" />
                </p>
                <h2 className="otc-tl-title">{activeEvent.title}</h2>
                <AnimatePresence mode="wait" initial={false}>
                  {(activePhoto?.caption || activePhoto?.emotion) && (
                    <motion.div
                      key={`${activeEvent.id}-${imageIndex}-${activePhoto?.id ?? "cover"}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.24 }}
                      className="otc-tl-photo-story"
                    >
                      <EmotionChip emotion={activePhoto?.emotion} size="sm" />
                      {activePhoto?.caption && (
                        <p className="otc-tl-photo-caption">{activePhoto.caption}</p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {voices.length > 0 && (
                  <div className="otc-tl-voices">
                    <div className="otc-tl-voice-chips" role="group" aria-label="Voices in this memory">
                      {voices.map((voice) => {
                        const active = selectedVoice?.userId === voice.userId;
                        const own = voice.userId === user?.id;
                        return (
                          <button
                            key={voice.userId}
                            type="button"
                            className={`otc-tl-voice-chip${active ? " is-active" : ""}${
                              voice.isPending ? " is-pending" : ""
                            }`}
                            aria-pressed={active}
                            onClick={() => handleVoiceClick(voice)}
                            title={
                              voice.isCreator
                                ? `${voice.name} started this memory`
                                : voice.isPending
                                  ? voice.userId === user?.id
                                    ? "Add your side"
                                    : `${voice.name} hasn't added their side yet`
                                  : `${voice.name}'s side`
                            }
                          >
                            <MemberAvatar
                              person={voice.profile}
                              name={voice.name}
                              size="xs"
                              pending={voice.isPending}
                            />
                            <span className="otc-tl-voice-name">{own ? "You" : voice.name}</span>
                            {voice.isCreator && <Star className="otc-tl-voice-star" />}
                          </button>
                        );
                      })}
                    </div>
                    {pendingOthers.length > 0 && (
                      <button
                        type="button"
                        className="otc-tl-nudge"
                        onClick={handleNudge}
                        disabled={nudgeMembers.isPending}
                        title={`Nudge ${pendingOthers.map((voice) => voice.name).join(", ")} to add their side`}
                      >
                        <BellRing aria-hidden="true" /> Nudge
                      </button>
                    )}
                  </div>
                )}

                <div className="otc-tl-body">
                  {selectedVoice && (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={selectedVoice.userId}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.22 }}
                        className="otc-tl-voice-story"
                      >
                        {selectedVoice.hasSide ? (
                          <>
                            <div className="otc-tl-voice-story-head">
                              <span>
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
                              <p className="otc-tl-desc">{selectedVoice.story}</p>
                            ) : (
                              <p className="otc-tl-voice-quiet">Shared a feeling, still finding the words.</p>
                            )}
                          </>
                        ) : selectedVoice.userId === user?.id ? (
                          <div className="otc-tl-pending">
                            <p>How did this day feel for you? Your side is still waiting.</p>
                            <button
                              type="button"
                              className="otc-tl-mini-btn"
                              onClick={() => setComposerOpen(true)}
                            >
                              <PenLine aria-hidden="true" /> Add your side
                            </button>
                          </div>
                        ) : (
                          <p className="otc-tl-voice-quiet">
                            <strong>{selectedVoice.name}</strong> hasn&apos;t added their side yet.
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  )}
                  {!selectedVoice && activeEvent.description && (
                    <p className="otc-tl-desc">{activeEvent.description}</p>
                  )}
                  {activeEvent.tags && activeEvent.tags.length > 0 && (
                    <div className="otc-tl-tags">
                      {activeEvent.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="otc-tl-divider" aria-hidden="true">
                  <Star />
                </div>
                <div className="otc-tl-actions">
                  {canManage && (
                    <Link
                      to={`${capsuleBase}/edit/${activeEvent.id}`}
                      className="otc-tl-pill otc-tl-pill-wide"
                    >
                      <Edit2 className="h-4 w-4" aria-hidden="true" /> Edit
                    </Link>
                  )}
                  {ownVoice && (
                    <button
                      type="button"
                      className="otc-tl-pill otc-tl-pill-wide otc-tl-pill-side"
                      onClick={() => setComposerOpen(true)}
                    >
                      <PenLine className="h-4 w-4" aria-hidden="true" />
                      {ownVoice.hasSide ? "Edit your side" : "Add your side"}
                    </button>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      className="otc-tl-pill otc-tl-pill-wide otc-tl-pill-danger"
                      onClick={() => setDeleteTarget({ id: activeEvent.id, title: activeEvent.title })}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                    </button>
                  )}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* The strip of dates */}
      <footer className="otc-tl-strip">
        <button
          type="button"
          className="otc-tl-strip-arrow"
          aria-label="Earlier memory"
          onClick={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div ref={stripRef} className="otc-tl-track">
          <div className="otc-tl-nodes">
            <span className="otc-tl-line" aria-hidden="true" />
            <span className="otc-tl-line-fill" style={{ width: `${fill}%` }} aria-hidden="true" />
            {sortedEvents.map((event, i) => {
              const isActive = i === activeIndex;
              return (
                <button
                  key={event.id}
                  type="button"
                  data-dot={i}
                  className={`otc-tl-node${isActive ? " is-active" : ""}`}
                  onClick={() => goTo(i)}
                  aria-label={`${event.title}, ${format(new Date(event.event_date), "MMM d")}`}
                  aria-current={isActive}
                >
                  <span className="otc-tl-dot">{isActive && <Star />}</span>
                  <span className="otc-tl-node-date">{format(new Date(event.event_date), "MMM d")}</span>
                  {isActive && <span className="otc-tl-node-title">{event.title}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="otc-tl-strip-arrow"
          aria-label="Later memory"
          onClick={() => goTo(activeIndex + 1)}
          disabled={activeIndex === sortedEvents.length - 1}
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <Link to={`${capsuleBase}/home`} onClick={rememberOpen} className="otc-tl-pill otc-tl-viewall">
          View All Memories <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </footer>

      <AnimatePresence>
        {showSlideshow && sortedEvents.length > 0 && (
          <Slideshow events={sortedEvents} startIndex={activeIndex} onClose={() => setShowSlideshow(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {composerOpen && activeEvent && ownVoice && (
          <PerspectiveComposer
            key={`${activeEvent.id}-${ownVoice.userId}`}
            event={activeEvent}
            perspectiveId={ownPerspective?.id ?? null}
            initialEmotion={selectedVoice?.userId === ownVoice.userId ? selectedVoice.emotion : ownVoice.emotion}
            initialStory={selectedVoice?.userId === ownVoice.userId ? selectedVoice.story : ownVoice.story}
            onClose={() => setComposerOpen(false)}
          />
        )}
      </AnimatePresence>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteEvent.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-300" aria-hidden="true" />
              Delete this memory?
            </AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.title}”, everyone&apos;s sides of the story, and all of its photos will be removed for everyone in this capsule. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteEvent.isPending}>Keep memory</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-600/90"
              disabled={deleteEvent.isPending}
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
            >
              {deleteEvent.isPending ? "Deleting..." : "Delete memory"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TimelineShell>
  );
}
