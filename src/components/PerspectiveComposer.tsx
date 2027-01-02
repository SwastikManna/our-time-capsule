import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, ImagePlus, PenLine, Sparkles, X } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Event } from "@/hooks/useEvents";
import { useSavePerspective } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { EMOTIONS } from "@/lib/emotions";
import { personName } from "@/lib/people";
import MemberAvatar from "@/components/MemberAvatar";
import "./PerspectiveComposer.css";

type OwnPhoto = {
  key: string;
  id?: string;
  file?: File;
  url: string;
};

interface PerspectiveComposerProps {
  event: Event;
  /** The signed-in member's existing side, if they already added one. */
  perspectiveId?: string | null;
  initialEmotion?: string | null;
  initialStory?: string;
  onClose: () => void;
}

/** A focused one-screen card where a member writes (or edits) their own side of a memory. */
export default function PerspectiveComposer({
  event,
  perspectiveId,
  initialEmotion,
  initialStory,
  onClose,
}: PerspectiveComposerProps) {
  const { activeCapsule, user, profile } = useAuth();
  const savePerspective = useSavePerspective();
  const [emotion, setEmotion] = useState(initialEmotion ?? "");
  const [story, setStory] = useState(initialStory ?? "");
  const [showErrors, setShowErrors] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const createdUrls = useRef<string[]>([]);

  const ownImages = useMemo(
    () =>
      (event.images ?? []).filter(
        (image) => perspectiveId && image.perspective_id === perspectiveId
      ),
    [event.images, perspectiveId]
  );

  const initialIds = useMemo(() => ownImages.map((image) => image.id), [ownImages]);

  const [photos, setPhotos] = useState<OwnPhoto[]>(() =>
    ownImages.map((image) => ({ key: image.id, id: image.id, url: image.url }))
  );

  const sharedCover = useMemo(
    () =>
      (event.images ?? []).find((image) => !image.perspective_id) ??
      (event.images ?? [])[0],
    [event.images]
  );

  useEffect(
    () => () => {
      createdUrls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  useEffect(() => {
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape" && !savePerspective.isPending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, savePerspective.isPending]);

  const addFiles = (incoming: File[]) => {
    const imageFiles = incoming.filter((file) => file.type.startsWith("image/"));
    if (!imageFiles.length) return;
    setPhotos((prev) => [
      ...prev,
      ...imageFiles.map((file) => {
        const url = URL.createObjectURL(file);
        createdUrls.current.push(url);
        return { key: crypto.randomUUID(), file, url };
      }),
    ]);
  };

  const removePhoto = (key: string) => {
    setPhotos((prev) => {
      const target = prev.find((photo) => photo.key === key);
      if (target && !target.id) {
        URL.revokeObjectURL(target.url);
        createdUrls.current = createdUrls.current.filter((url) => url !== target.url);
      }
      return prev.filter((photo) => photo.key !== key);
    });
  };

  const emotionMissing = !emotion;
  const storyMissing = !story.trim();

  const handleSave = () => {
    if (emotionMissing || storyMissing) {
      setShowErrors(true);
      toast.error(
        emotionMissing ? "Pick how this memory felt for you." : "Write a few words about your side."
      );
      return;
    }
    if (!activeCapsule?.id) return;
    const keptIds = new Set(photos.filter((photo) => photo.id).map((photo) => photo.id as string));
    const removedImageIds = initialIds.filter((id) => !keptIds.has(id));
    const newFiles = photos
      .filter((photo) => !!photo.file)
      .map((photo) => photo.file as File);

    savePerspective.mutate(
      {
        eventId: event.id,
        capsuleId: activeCapsule.id,
        emotion,
        story: story.trim(),
        newFiles,
        removedImageIds,
      },
      {
        onSuccess: () => {
          toast.success("Your side is saved ♡");
          onClose();
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Could not save your side"),
      }
    );
  };

  const parsedDate = new Date(event.event_date);
  const userName = personName(profile, "You");

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="otc-pc-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Your side of ${event.title}`}
      onClick={() => {
        if (!savePerspective.isPending) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.97 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="otc-pc-card"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="otc-pc-head">
          <div className="otc-pc-head-main">
            <MemberAvatar person={profile} name={userName} size="md" />
            <div className="otc-pc-head-text">
              <p className="otc-pc-kicker">
                <PenLine aria-hidden="true" /> {perspectiveId ? "Edit your side" : "Add your side"}
              </p>
              <h2>{event.title}</h2>
            </div>
          </div>
          <button
            type="button"
            className="otc-pc-close"
            onClick={onClose}
            aria-label="Close"
            disabled={savePerspective.isPending}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="otc-pc-body">
          <div className="otc-pc-form">
            <div className="otc-pc-field">
              <span className="otc-pc-label">How did this day feel for you?</span>
              <div
                className={`otc-pc-emotions${showErrors && emotionMissing ? " has-error" : ""}`}
                role="group"
                aria-label="Your emotion"
              >
                {EMOTIONS.map((item) => {
                  const Icon = item.icon;
                  const active = emotion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`otc-pc-emo${active ? " is-on" : ""}`}
                      aria-pressed={active}
                      onClick={() => setEmotion(item.id)}
                    >
                      <Icon aria-hidden="true" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {showErrors && emotionMissing && (
                <p className="otc-pc-error">Pick how this memory felt for you.</p>
              )}
            </div>

            <div className="otc-pc-field otc-pc-story-field">
              <label htmlFor="perspective-story" className="otc-pc-label">
                Your side of the story
              </label>
              <textarea
                id="perspective-story"
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="What do you remember most? How did it feel from where you stood?"
                className={`otc-pc-story${showErrors && storyMissing ? " has-error" : ""}`}
                aria-label="Your side of the story"
              />
              {showErrors && storyMissing && (
                <p className="otc-pc-error">Write a few words about your side.</p>
              )}
            </div>

            <div className="otc-pc-field">
              <span className="otc-pc-label">
                <ImagePlus aria-hidden="true" /> Add photos from your view{" "}
                <em>(optional)</em>
              </span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
              {photos.length > 0 && (
                <div className="otc-pc-photos">
                  {photos.map((photo) => (
                    <span key={photo.key} className="otc-pc-photo">
                      <img src={photo.url} alt="" draggable={false} />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        title="Remove photo"
                        onClick={() => removePhoto(photo.key)}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="otc-pc-add"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus aria-hidden="true" />
                {photos.length ? "Add more photos" : "Choose photos"}
              </button>
            </div>
          </div>

          <aside className="otc-pc-side">
            <div className="otc-pc-cover">
              {sharedCover?.url ? (
                <img src={sharedCover.url} alt="" draggable={false} />
              ) : (
                <Sparkles aria-hidden="true" />
              )}
            </div>
            <p className="otc-pc-date">
              <CalendarDays aria-hidden="true" />
              {Number.isNaN(parsedDate.getTime())
                ? "A day worth keeping"
                : format(parsedDate, "MMMM d, yyyy")}
            </p>
            <p className="otc-pc-side-note">
              The memory stays the same — this is how it looked through your eyes.
            </p>
          </aside>
        </div>

        <footer className="otc-pc-foot">
          <span className="otc-pc-hint">
            <Sparkles aria-hidden="true" /> Everyone in the capsule will see your side.
          </span>
          <div className="otc-pc-actions">
            <button
              type="button"
              className="otc-pc-cancel"
              onClick={onClose}
              disabled={savePerspective.isPending}
            >
              Cancel
            </button>
            <button
              type="button"
              className="otc-pc-save"
              onClick={handleSave}
              disabled={savePerspective.isPending}
            >
              {savePerspective.isPending ? "Saving..." : "Save my side"}
              <Sparkles aria-hidden="true" />
            </button>
          </div>
        </footer>
      </motion.div>
    </motion.div>
  );
}
