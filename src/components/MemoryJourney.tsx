import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Images,
  PenLine,
  Plus,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Event, ExistingImageUpdate, UploadImageInput } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { EMOTIONS } from "@/lib/emotions";
import EmotionChip from "@/components/EmotionChip";
import "./MemoryJourney.css";

const MAX_TITLE_LENGTH = 20;
const MAX_CAPTION_LENGTH = 120;

const STEPS = [
  { key: "moment", label: "The Moment", icon: Heart },
  { key: "frames", label: "The Frames", icon: Images },
  { key: "story", label: "The Story", icon: PenLine },
  { key: "seal", label: "Seal It", icon: Sparkles },
] as const;

export interface MemoryJourneySubmit {
  title: string;
  description: string;
  event_date: string;
  tags: string[];
  newImages: UploadImageInput[];
  existingImages: ExistingImageUpdate[];
  removedImageIds: string[];
  /** The signed-in member's own feeling and side of the story. */
  emotion: string;
  story: string;
}

interface MemoryJourneyProps {
  initialData?: Event;
  isLoading?: boolean;
  draftStorageKey?: string;
  onSubmit: (data: MemoryJourneySubmit) => void;
}

type PhotoDraft = {
  key: string;
  id?: string;
  file?: File;
  url: string;
  caption: string;
  emotion: string;
};

type SavedPhotoNote = { caption: string; emotion: string };

type SavedDraft = {
  title?: string;
  description?: string;
  emotion?: string;
  eventDate?: string;
  tags?: string[];
  tagInput?: string;
  photoNotes?: SavedPhotoNote[];
};

function localDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function MemoryJourney({
  initialData,
  isLoading,
  draftStorageKey,
  onSubmit,
}: MemoryJourneyProps) {
  const today = useMemo(() => localDateString(new Date()), []);
  const yesterday = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return localDateString(d);
  }, []);

  const { user } = useAuth();
  const ownPerspective = useMemo(
    () => initialData?.perspectives?.find((item) => item.user_id === user?.id) ?? null,
    [initialData?.perspectives, user?.id]
  );
  const sharedInitialImages = useMemo(
    () => (initialData?.images ?? []).filter((img) => !img.perspective_id),
    [initialData?.images]
  );

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(
    ownPerspective?.story ?? initialData?.description ?? ""
  );
  const [emotion, setEmotion] = useState(
    ownPerspective?.emotion ?? sharedInitialImages[0]?.emotion ?? ""
  );
  const [eventDate, setEventDate] = useState(initialData?.event_date ?? today);
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [photos, setPhotos] = useState<PhotoDraft[]>(() =>
    sharedInitialImages.map((img) => ({
      key: img.id,
      id: img.id,
      url: img.url,
      caption: img.caption ?? "",
      emotion: img.emotion ?? "",
    }))
  );
  const [showErrors, setShowErrors] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const createdUrls = useRef<string[]>([]);
  const savedNotesRef = useRef<SavedPhotoNote[]>([]);
  const draftHydrated = useRef(false);

  // Restore a saved draft for a new memory (photos themselves can't survive a refresh).
  useEffect(() => {
    if (draftHydrated.current) return;
    draftHydrated.current = true;
    if (!draftStorageKey || initialData) return;

    const rawDraft = localStorage.getItem(draftStorageKey);
    if (!rawDraft) return;
    try {
      const draft = JSON.parse(rawDraft) as SavedDraft;
      setTitle((draft.title ?? "").slice(0, MAX_TITLE_LENGTH));
      setDescription(draft.description ?? "");
      if (draft.emotion) setEmotion(draft.emotion);
      setEventDate(draft.eventDate || today);
      setTags(Array.isArray(draft.tags) ? draft.tags : []);
      setTagInput(draft.tagInput ?? "");
      savedNotesRef.current = Array.isArray(draft.photoNotes) ? draft.photoNotes : [];
      setRestoredDraft(true);
    } catch (error) {
      console.error("Could not restore memory draft", error);
    }
  }, [draftStorageKey, initialData, today]);

  // Persist the draft as it is written, and clear it once there is nothing to remember.
  useEffect(() => {
    if (!draftStorageKey || initialData) return;
    const photoNotes = photos
      .filter((photo) => !photo.id)
      .map((photo) => ({ caption: photo.caption, emotion: photo.emotion }));
    const hasNotes = photoNotes.some((note) => note.caption.trim() || note.emotion);
    const hasContent = !!(
      title.trim() ||
      description.trim() ||
      emotion ||
      (eventDate && eventDate !== today) ||
      tags.length ||
      tagInput.trim() ||
      hasNotes
    );
    if (!hasContent) {
      localStorage.removeItem(draftStorageKey);
      return;
    }
    const draft: SavedDraft = {
      title,
      description,
      emotion,
      eventDate,
      tags,
      tagInput,
      photoNotes,
    };
    localStorage.setItem(draftStorageKey, JSON.stringify(draft));
  }, [description, draftStorageKey, emotion, eventDate, initialData, photos, tagInput, tags, title, today]);

  useEffect(
    () => () => {
      createdUrls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  const addFiles = (incoming: File[]) => {
    const imageFiles = incoming.filter((file) => file.type.startsWith("image/"));
    if (!imageFiles.length) return;

    setPhotos((prev) => {
      const startIndex = prev.length;
      const saved = savedNotesRef.current;
      const added = imageFiles.map((file, i) => {
        const url = URL.createObjectURL(file);
        createdUrls.current.push(url);
        const note = saved[startIndex + i];
        return {
          key: crypto.randomUUID(),
          file,
          url,
          caption: (note?.caption ?? "").slice(0, MAX_CAPTION_LENGTH),
          emotion: note?.emotion ?? "",
        };
      });
      return [...prev, ...added];
    });
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const updatePhoto = (key: string, patch: Partial<PhotoDraft>) => {
    setPhotos((prev) => prev.map((photo) => (photo.key === key ? { ...photo, ...patch } : photo)));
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

  const movePhoto = (index: number, delta: -1 | 1) => {
    setPhotos((prev) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
      return copy;
    });
  };

  const makeCover = (index: number) => {
    setPhotos((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const copy = [...prev];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  };

  const addTag = () => {
    const next = tagInput.trim().toLowerCase();
    if (next && !tags.includes(next)) setTags([...tags, next]);
    setTagInput("");
  };

  const titleMissing = !title.trim();
  const dateMissing = !eventDate;

  const validateStep = (target: number): string | null => {
    if (target === 0) {
      if (titleMissing) return "Give this memory a title.";
      if (dateMissing) return "Pick the day this happened.";
    }
    if (target === 1) {
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        if (!photo.caption.trim()) return `Add a caption for photo ${i + 1}.`;
        if (!photo.emotion) return `Pick an emotion for photo ${i + 1}.`;
      }
    }
    if (target === 2 && !emotion) {
      return "Pick how this memory felt for you.";
    }
    return null;
  };

  const goToStep = (next: number) => {
    if (next === step) return;
    if (next < step) {
      setDirection(-1);
      setShowErrors(false);
      setStep(next);
      return;
    }
    for (let s = step; s < next; s++) {
      const error = validateStep(s);
      if (error) {
        setShowErrors(true);
        if (s !== step) {
          setDirection(1);
          setStep(s);
        }
        toast.error(error);
        return;
      }
    }
    setDirection(1);
    setShowErrors(false);
    setStep(next);
  };

  const nextStep = () => {
    const error = validateStep(step);
    if (error) {
      setShowErrors(true);
      toast.error(error);
      return;
    }
    setDirection(1);
    setShowErrors(false);
    setStep((prev) => Math.min(3, prev + 1));
  };

  const prevStep = () => {
    setDirection(-1);
    setShowErrors(false);
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleSeal = () => {
    for (let s = 0; s < 3; s++) {
      const error = validateStep(s);
      if (error) {
        setShowErrors(true);
        setDirection(-1);
        setStep(s);
        toast.error(error);
        return;
      }
    }

    const existingImages: ExistingImageUpdate[] = [];
    const newImages: UploadImageInput[] = [];
    const keptIds = new Set<string>();
    photos.forEach((photo, index) => {
      if (photo.id) {
        keptIds.add(photo.id);
        existingImages.push({
          id: photo.id,
          caption: photo.caption.trim().slice(0, MAX_CAPTION_LENGTH),
          emotion: photo.emotion,
          sortOrder: index,
        });
      } else if (photo.file) {
        newImages.push({
          file: photo.file,
          caption: photo.caption.trim().slice(0, MAX_CAPTION_LENGTH),
          emotion: photo.emotion,
          sortOrder: index,
        });
      }
    });
    const removedImageIds = sharedInitialImages
      .filter((image) => !keptIds.has(image.id))
      .map((image) => image.id);

    onSubmit({
      title: title.trim().slice(0, MAX_TITLE_LENGTH),
      description: description.trim(),
      event_date: eventDate,
      tags,
      newImages,
      existingImages,
      removedImageIds,
      emotion,
      story: description.trim(),
    });
  };

  const cover = photos[0];
  const previewDate = useMemo(() => {
    if (!eventDate) return null;
    const parsed = new Date(`${eventDate}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [eventDate]);

  const stepVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 34 : -34 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -24 : 24 }),
  };

  return (
    <div className="otc-journey">
      <div className="otc-journey-card">
        <nav className="otc-j-ribbon" aria-label="Memory journey">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            const isCurrent = index === step;
            const isDone = index < step;
            return (
              <Fragment key={item.key}>
                {index > 0 && (
                  <span
                    className={`otc-j-ribbon-line${index <= step ? " is-filled" : ""}`}
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  className={`otc-j-ribbon-step${isCurrent ? " is-current" : ""}${
                    isDone ? " is-done" : ""
                  }`}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => goToStep(index)}
                >
                  <span className="otc-j-ribbon-dot">
                    {isDone ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}
                  </span>
                  <span className="otc-j-ribbon-label">{item.label}</span>
                </button>
              </Fragment>
            );
          })}
        </nav>

        {restoredDraft && (
          <div className="otc-j-note">
            Welcome back — we restored your saved draft. If your phone refreshed, just reselect
            your photos and keep going.
          </div>
        )}

        <div className="otc-j-stage">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="otc-j-step-wrap"
            >
              {step === 0 && (
                <div className="otc-j-step otc-j-moment">
                  <p className="otc-j-kicker">
                    <FlashStepIcon /> Chapter One
                  </p>
                  <h2 className="otc-j-heading">What should we call this memory?</h2>
                  <div
                    className={`otc-j-title-wrap${
                      showErrors && titleMissing ? " has-error" : ""
                    }`}
                  >
                    <input
                      id="memory-title"
                      value={title}
                      autoFocus={!initialData}
                      onChange={(e) => setTitle(e.target.value.slice(0, MAX_TITLE_LENGTH))}
                      placeholder="e.g. Our First Adventure..."
                      maxLength={MAX_TITLE_LENGTH}
                      aria-label="Memory title"
                      className="otc-j-title-input"
                    />
                    <span className="otc-j-count">
                      {title.length}/{MAX_TITLE_LENGTH}
                    </span>
                  </div>
                  {showErrors && titleMissing && (
                    <p className="otc-j-inline-error">Give this memory a title to continue.</p>
                  )}

                  <div className="otc-j-date-block">
                    <span className="otc-j-date-label">
                      <CalendarDays aria-hidden="true" /> When did it happen?
                    </span>
                    <div className="otc-j-date-row">
                      <input
                        id="memory-date"
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        aria-label="Memory date"
                        className={`otc-j-date-input${
                          showErrors && dateMissing ? " has-error" : ""
                        }`}
                      />
                      <div className="otc-j-date-chips">
                        <button
                          type="button"
                          className={eventDate === today ? "is-on" : undefined}
                          onClick={() => setEventDate(today)}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          className={eventDate === yesterday ? "is-on" : undefined}
                          onClick={() => setEventDate(yesterday)}
                        >
                          Yesterday
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div
                  className={`otc-j-step otc-j-frames${dragOver ? " is-dragging" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setDragOver(false);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    addFiles(Array.from(e.dataTransfer.files));
                  }}
                >
                  <div className="otc-j-step-head">
                    <div>
                      <h2 className="otc-j-heading">Every picture has its own little feeling.</h2>
                      <p className="otc-j-sub">
                        Write what was happening and pick the emotion it carries.
                      </p>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFiles}
                      className="hidden"
                    />
                    {photos.length > 0 && (
                      <button
                        type="button"
                        className="otc-j-add-btn"
                        onClick={() => fileRef.current?.click()}
                      >
                        <ImagePlus aria-hidden="true" /> Add photos
                      </button>
                    )}
                  </div>

                  {photos.length === 0 ? (
                    <button
                      type="button"
                      className={`otc-j-drop${dragOver ? " is-over" : ""}`}
                      onClick={() => fileRef.current?.click()}
                    >
                      <ImagePlus aria-hidden="true" />
                      <span>Drop your photos here, or click to choose</span>
                      <small>Each one becomes a little story card</small>
                    </button>
                  ) : (
                    <div className="otc-j-photos">
                      {photos.map((photo, index) => {
                        const captionMissing = showErrors && !photo.caption.trim();
                        const emotionMissing = showErrors && !photo.emotion;
                        return (
                          <article
                            key={photo.key}
                            className={`otc-j-photo-card${
                              captionMissing || emotionMissing ? " has-error" : ""
                            }`}
                          >
                            <div className="otc-j-photo-frame">
                              <img src={photo.url} alt="" draggable={false} />
                              {index === 0 && (
                                <span className="otc-j-cover-badge">
                                  <Star aria-hidden="true" /> Cover
                                </span>
                              )}
                              <div className="otc-j-photo-tools">
                                <button
                                  type="button"
                                  aria-label={`Move photo ${index + 1} earlier`}
                                  title="Move earlier"
                                  disabled={index === 0}
                                  onClick={() => movePhoto(index, -1)}
                                >
                                  <ChevronLeft aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Make photo ${index + 1} the cover`}
                                  title="Make cover"
                                  disabled={index === 0}
                                  onClick={() => makeCover(index)}
                                >
                                  <Star aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move photo ${index + 1} later`}
                                  title="Move later"
                                  disabled={index === photos.length - 1}
                                  onClick={() => movePhoto(index, 1)}
                                >
                                  <ChevronRight aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove photo ${index + 1}`}
                                  title="Remove photo"
                                  className="otc-j-remove"
                                  onClick={() => removePhoto(photo.key)}
                                >
                                  <X aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                            <div className="otc-j-photo-fields">
                              <div
                                className={`otc-j-caption-wrap${
                                  captionMissing ? " has-error" : ""
                                }`}
                              >
                                <input
                                  value={photo.caption}
                                  onChange={(e) =>
                                    updatePhoto(photo.key, {
                                      caption: e.target.value.slice(0, MAX_CAPTION_LENGTH),
                                    })
                                  }
                                  maxLength={MAX_CAPTION_LENGTH}
                                  placeholder={`What was happening in photo ${index + 1}?`}
                                  aria-label={`Caption for photo ${index + 1}`}
                                  className="otc-j-caption-input"
                                />
                                <span className="otc-j-mini-count">
                                  {photo.caption.length}/{MAX_CAPTION_LENGTH}
                                </span>
                              </div>
                              <div
                                className={`otc-j-emotions${emotionMissing ? " has-error" : ""}`}
                                role="group"
                                aria-label={`Emotion for photo ${index + 1}`}
                              >
                                {EMOTIONS.map((emotion) => {
                                  const Icon = emotion.icon;
                                  const active = photo.emotion === emotion.id;
                                  return (
                                    <button
                                      key={emotion.id}
                                      type="button"
                                      className={`otc-j-emo${active ? " is-on" : ""}`}
                                      aria-pressed={active}
                                      onClick={() =>
                                        updatePhoto(photo.key, { emotion: emotion.id })
                                      }
                                    >
                                      <Icon aria-hidden="true" />
                                      {emotion.label}
                                    </button>
                                  );
                                })}
                              </div>
                              {showErrors && (captionMissing || emotionMissing) && (
                                <p className="otc-j-card-error">
                                  {captionMissing
                                    ? "Add a caption for this photo."
                                    : "Pick how this photo felt."}
                                </p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                      <button
                        type="button"
                        className="otc-j-add-card"
                        onClick={() => fileRef.current?.click()}
                      >
                        <ImagePlus aria-hidden="true" />
                        <span>Add more photos</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="otc-j-step otc-j-story">
                  <div className="otc-j-step-head">
                    <div>
                      <h2 className="otc-j-heading">How did this day feel for you?</h2>
                      <p className="otc-j-sub">
                        Pick a feeling, then tell your side of the story like a letter to your future selves.
                      </p>
                    </div>
                  </div>
                  <div className="otc-j-story-emo">
                    <span className="otc-j-story-emo-label">Your feeling</span>
                    <div
                      className={`otc-j-emotions${showErrors && !emotion ? " has-error" : ""}`}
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
                            className={`otc-j-emo${active ? " is-on" : ""}`}
                            aria-pressed={active}
                            onClick={() => setEmotion(item.id)}
                          >
                            <Icon aria-hidden="true" />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                    {showErrors && !emotion && (
                      <p className="otc-j-card-error">Pick how this memory felt for you.</p>
                    )}
                  </div>
                  <textarea
                    id="memory-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What do you want to remember about this day?"
                    aria-label="Your side of the story"
                    className="otc-j-story-text"
                  />
                  <div className="otc-j-tags-block">
                    <label htmlFor="memory-tag" className="otc-j-tags-label">
                      <Tag aria-hidden="true" /> Little labels
                    </label>
                    <div className="otc-j-tag-add">
                      <input
                        id="memory-tag"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag();
                          }
                        }}
                        placeholder="e.g. travel, friends, sunset..."
                        className="otc-j-tag-input"
                      />
                      <button type="button" onClick={addTag}>
                        <Plus aria-hidden="true" /> Add
                      </button>
                    </div>
                    {tags.length > 0 && (
                      <div className="otc-j-tags">
                        {tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            aria-label={`Remove tag ${tag}`}
                            onClick={() => setTags(tags.filter((item) => item !== tag))}
                          >
                            {tag}
                            <X aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="otc-j-step otc-j-seal">
                  <div className="otc-j-step-head">
                    <div>
                      <h2 className="otc-j-heading">
                        {initialData ? "Look it over before saving." : "One last look before you seal it."}
                      </h2>
                      <p className="otc-j-sub">
                        This is how your memory will live in the capsule.
                      </p>
                    </div>
                  </div>
                  <div className="otc-j-preview">
                    <div className="otc-j-preview-photo">
                      {cover ? (
                        <>
                          <img src={cover.url} alt="" className="otc-j-preview-blur" aria-hidden="true" />
                          <img
                            src={cover.url}
                            alt={title || "Memory cover"}
                            className="otc-j-preview-main"
                          />
                        </>
                      ) : (
                        <div className="otc-j-preview-blank">
                          <Heart strokeWidth={1.2} aria-hidden="true" />
                        </div>
                      )}
                      {photos.length > 0 && (
                        <span className="otc-j-preview-count">
                          {photos.length} {photos.length === 1 ? "photo" : "photos"}
                        </span>
                      )}
                    </div>
                    <div className="otc-j-preview-copy">
                      <p className="otc-j-preview-date">
                        <CalendarDays aria-hidden="true" />
                        {previewDate ? format(previewDate, "MMMM d, yyyy") : "Pick a date"}
                      </p>
                      <h3>{title.trim() || "Untitled memory"}</h3>
                      {emotion && (
                        <div className="otc-j-preview-voice">
                          <EmotionChip emotion={emotion} size="sm" />
                          <span>Your side</span>
                        </div>
                      )}
                      {description.trim() && (
                        <p className="otc-j-preview-desc">{description.trim()}</p>
                      )}
                      {tags.length > 0 && (
                        <div className="otc-j-preview-tags">
                          {tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      )}
                      {photos.length > 0 && (
                        <ul className="otc-j-preview-photos">
                          {photos.map((photo, index) => (
                            <li key={photo.key}>
                              <span className="otc-j-preview-num">{index + 1}</span>
                              <span className="otc-j-preview-cap">
                                {photo.caption.trim() || "Caption missing"}
                              </span>
                              <EmotionChip emotion={photo.emotion} size="sm" />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="otc-j-footer">
          <div className="otc-j-footer-left">
            {step > 0 ? (
              <button type="button" className="otc-j-back" onClick={prevStep} disabled={isLoading}>
                <ChevronLeft aria-hidden="true" /> Back
              </button>
            ) : (
              <span className="otc-j-footer-hint">Saved as a draft as you go</span>
            )}
          </div>
          <div className="otc-j-footer-right">
            <span className="otc-j-footer-progress">
              Step {step + 1} of {STEPS.length}
            </span>
            {step < 3 ? (
              <button type="button" className="otc-j-next" onClick={nextStep}>
                Continue <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="otc-j-next otc-j-seal-btn"
                onClick={handleSeal}
                disabled={isLoading}
              >
                {isLoading
                  ? "Saving..."
                  : initialData
                    ? "Save changes"
                    : "Seal this memory"}
                <Sparkles aria-hidden="true" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

function FlashStepIcon() {
  return <Sparkles aria-hidden="true" />;
}
