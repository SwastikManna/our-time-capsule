import { useEffect, useRef, useState } from "react";
import { X, ImagePlus, Sparkles, Star, CalendarDays, FileText, Tag, Image as ImageIcon, ArrowRight } from "lucide-react";
import type { Event } from "@/hooks/useEvents";

const MAX_TITLE_LENGTH = 20;

interface EventDraft {
  title: string;
  description: string;
  eventDate: string;
  tags: string[];
  tagInput: string;
}

interface EventFormProps {
  initialData?: Event;
  onSubmit: (data: {
    title: string;
    description: string;
    event_date: string;
    tags: string[];
    files: File[];
    removedImageIds: string[];
  }) => void;
  isLoading?: boolean;
  draftStorageKey?: string;
}

export default function EventForm({ initialData, onSubmit, isLoading, draftStorageKey }: EventFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [eventDate, setEventDate] = useState(initialData?.event_date ?? "");
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const existingImages = initialData?.images?.filter((img) => !removedImageIds.includes(img.id)) ?? [];

  useEffect(() => {
    if (!draftStorageKey || initialData) return;

    const rawDraft = localStorage.getItem(draftStorageKey);
    if (!rawDraft) return;

    try {
      const draft = JSON.parse(rawDraft) as Partial<EventDraft>;
      setTitle((draft.title ?? "").slice(0, MAX_TITLE_LENGTH));
      setDescription(draft.description ?? "");
      setEventDate(draft.eventDate ?? "");
      setTags(draft.tags ?? []);
      setTagInput(draft.tagInput ?? "");
      setRestoredDraft(true);
    } catch (error) {
      console.error("Could not restore memory draft", error);
    }
  }, [draftStorageKey, initialData]);

  useEffect(() => {
    if (!draftStorageKey || initialData) return;

    const draft: EventDraft = {
      title,
      description,
      eventDate,
      tags,
      tagInput,
    };

    const hasContent = !!(
      draft.title.trim() ||
      draft.description.trim() ||
      draft.eventDate ||
      draft.tags.length ||
      draft.tagInput.trim()
    );

    if (!hasContent) {
      localStorage.removeItem(draftStorageKey);
      return;
    }

    localStorage.setItem(draftStorageKey, JSON.stringify(draft));
  }, [description, draftStorageKey, eventDate, initialData, tagInput, tags, title]);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput("");
  };

  const addFiles = (newFiles: File[]) => {
    if (!newFiles.length) return;
    setFiles((prev) => [...prev, ...newFiles]);
    newFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => setPreviews((p) => [...p, reader.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const removeNewFile = (idx: number) => {
    setFiles((f) => f.filter((_, i) => i !== idx));
    setPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // The saved draft is cleared by the parent only after the save succeeds,
    // so a failed request doesn't throw away what the person typed.
    onSubmit({
      title: title.slice(0, MAX_TITLE_LENGTH),
      description,
      event_date: eventDate,
      tags,
      files,
      removedImageIds,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="otc-form">
      <div className="otc-form-card">
        {restoredDraft && (
          <div className="otc-form-note">
            Restored your saved draft. If your phone refreshed while picking photos, just reselect the images and keep going.
          </div>
        )}

        <div className="otc-cols">
        <div className="otc-col">
        <div className="otc-field">
          <label htmlFor="title" className="otc-label"><Star /> Title</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, MAX_TITLE_LENGTH))}
            placeholder="e.g. Our First Adventure..."
            required
            maxLength={MAX_TITLE_LENGTH}
            className="otc-input"
          />
          <span className="otc-char-count">
            {title.length}/{MAX_TITLE_LENGTH}
          </span>
        </div>

        <div className="otc-field">
          <label htmlFor="date" className="otc-label"><CalendarDays /> Date</label>
          <input
            id="date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
            className="otc-input"
          />
        </div>

        <div className="otc-field otc-grow">
          <label htmlFor="description" className="otc-label"><FileText /> Description</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share the story of this memory..."
            rows={4}
            className="otc-input"
          />
        </div>

        </div>
        <span className="otc-sep" aria-hidden="true" />
        <div className="otc-col">
        <div className="otc-field">
          <label className="otc-label"><Tag /> Tags</label>
          <div className="otc-row">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              placeholder="e.g. travel, friends, sunset..."
              className="otc-input"
            />
            <button type="button" onClick={addTag} className="otc-add">+ Add</button>
          </div>
          {tags.length > 0 && (
            <div className="otc-tags">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="otc-tag"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                >
                  {tag}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="otc-field otc-grow">
          <label className="otc-label"><ImageIcon /> Media</label>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              addFiles(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/")));
            }}
            className={`otc-drop${dragOver ? " is-over" : ""}`}
          >
            <ImagePlus />
            <span>Click to upload photos</span>
            <small>(or drag and drop)</small>
          </button>

          {(existingImages.length > 0 || previews.length > 0) && (
            <div className="otc-thumbs">
              {existingImages.map((img) => (
                <div key={img.id} className="otc-thumb">
                  <img src={img.url} alt="" />
                  <button type="button" aria-label="Remove photo" onClick={() => setRemovedImageIds((ids) => [...ids, img.id])}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={`new-${i}`} className="otc-thumb">
                  <img src={src} alt="" />
                  <button type="button" aria-label="Remove photo" onClick={() => removeNewFile(i)}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
        </div>
      </div>

      <button type="submit" disabled={isLoading} className="otc-save">
        <Sparkles className="w-4 h-4" />
        {isLoading ? "Saving..." : initialData ? "Update Memory" : "Save Memory"}
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
