import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { X, ImagePlus, Sparkles } from "lucide-react";
import type { Event } from "@/hooks/useEvents";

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
  const fileRef = useRef<HTMLInputElement>(null);

  const existingImages = initialData?.images?.filter((img) => !removedImageIds.includes(img.id)) ?? [];

  useEffect(() => {
    if (!draftStorageKey || initialData) return;

    const rawDraft = localStorage.getItem(draftStorageKey);
    if (!rawDraft) return;

    try {
      const draft = JSON.parse(rawDraft) as Partial<EventDraft>;
      setTitle(draft.title ?? "");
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

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files ?? []);
    setFiles((prev) => [...prev, ...newFiles]);
    newFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => setPreviews((p) => [...p, reader.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeNewFile = (idx: number) => {
    setFiles((f) => f.filter((_, i) => i !== idx));
    setPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftStorageKey && !initialData) {
      localStorage.removeItem(draftStorageKey);
    }
    onSubmit({ title, description, event_date: eventDate, tags, files, removedImageIds });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto">
      <div className="glass-card-strong rounded-3xl p-6 sm:p-8 space-y-6">
        {restoredDraft && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
            Restored your saved draft. If your phone refreshed while picking photos, just reselect the images and keep going.
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="title" className="font-display text-lg">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Our first dance..."
            required
            className="rounded-full h-12 px-5 bg-background/50 focus:bg-background transition-colors"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="date" className="font-display text-lg">Date</Label>
          <Input
            id="date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
            className="rounded-full h-12 px-5 bg-background/50 focus:bg-background transition-colors"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description" className="font-display text-lg">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell the story of this memory..."
            rows={5}
            className="rounded-2xl resize-none bg-background/50 focus:bg-background transition-colors p-4"
          />
        </div>

        <div className="space-y-2">
          <Label className="font-display text-lg">Tags</Label>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              placeholder="e.g. trip, special day"
              className="rounded-full bg-background/50 focus:bg-background transition-colors"
            />
            <Button type="button" variant="secondary" onClick={addTag} className="rounded-full">Add</Button>
          </div>
          {tags.length > 0 && (
            <motion.div layout className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag) => (
                <motion.div key={tag} layout initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                  <Badge variant="secondary" className="gap-1 rounded-full px-3 cursor-pointer hover:bg-destructive/10 transition-colors">
                    {tag}
                    <X className="w-3 h-3" onClick={() => setTags(tags.filter((t) => t !== tag))} />
                  </Badge>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>

        <div className="space-y-3">
          <Label className="font-display text-lg">Photos</Label>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
          <motion.button
            type="button"
            onClick={() => fileRef.current?.click()}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center gap-3 text-muted-foreground hover:border-primary hover:text-primary transition-all duration-300 bg-background/30 hover:bg-primary/5"
          >
            <ImagePlus className="w-10 h-10" />
            <span className="text-sm font-medium">Click to upload photos</span>
            <span className="text-xs">JPG, PNG, WEBP supported</span>
          </motion.button>

          {(existingImages.length > 0 || previews.length > 0) && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-3">
              {existingImages.map((img) => (
                <motion.div
                  key={img.id}
                  layout
                  className="relative group rounded-xl overflow-hidden aspect-square"
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/20 transition-colors" />
                  <button
                    type="button"
                    onClick={() => setRemovedImageIds((ids) => [...ids, img.id])}
                    className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              ))}
              {previews.map((src, i) => (
                <motion.div
                  key={`new-${i}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative group rounded-xl overflow-hidden aspect-square"
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/20 transition-colors" />
                  <button
                    type="button"
                    onClick={() => removeNewFile(i)}
                    className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Button type="submit" variant="romantic" size="lg" disabled={isLoading} className="w-full">
        <Sparkles className="w-4 h-4" />
        {isLoading ? "Saving..." : initialData ? "Update Memory" : "Save Memory"}
      </Button>
    </form>
  );
}
