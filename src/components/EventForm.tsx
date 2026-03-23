import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { X, Upload, ImagePlus } from "lucide-react";
import type { Event } from "@/hooks/useEvents";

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
}

export default function EventForm({ initialData, onSubmit, isLoading }: EventFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [eventDate, setEventDate] = useState(initialData?.event_date ?? "");
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const existingImages = initialData?.images?.filter((img) => !removedImageIds.includes(img.id)) ?? [];

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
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
    onSubmit({ title, description, event_date: eventDate, tags, files, removedImageIds });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto">
      <div className="space-y-2">
        <Label htmlFor="title" className="font-display text-lg">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Our first dance..."
          required
          className="rounded-full"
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
          className="rounded-full"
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
          className="rounded-2xl resize-none"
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
            className="rounded-full"
          />
          <Button type="button" variant="secondary" onClick={addTag}>Add</Button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1 rounded-full px-3">
                {tag}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setTags(tags.filter((t) => t !== tag))} />
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label className="font-display text-lg">Photos</Label>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
        >
          <ImagePlus className="w-8 h-8" />
          <span className="text-sm font-medium">Click to upload photos</span>
        </button>

        {(existingImages.length > 0 || previews.length > 0) && (
          <div className="grid grid-cols-3 gap-3 mt-3">
            {existingImages.map((img) => (
              <div key={img.id} className="relative group rounded-xl overflow-hidden aspect-square">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setRemovedImageIds((ids) => [...ids, img.id])}
                  className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {previews.map((src, i) => (
              <div key={i} className="relative group rounded-xl overflow-hidden aspect-square">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeNewFile(i)}
                  className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button type="submit" variant="romantic" size="lg" disabled={isLoading} className="w-full">
        <Upload className="w-4 h-4" />
        {isLoading ? "Saving..." : initialData ? "Update Memory" : "Save Memory"}
      </Button>
    </form>
  );
}
