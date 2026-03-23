import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface TagFilterProps {
  allTags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
}

export default function TagFilter({ allTags, selectedTags, onTagsChange }: TagFilterProps) {
  const [open, setOpen] = useState(false);

  if (allTags.length === 0) return null;

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  return (
    <div className="relative">
      <Button
        variant={selectedTags.length > 0 ? "default" : "outline"}
        size="sm"
        onClick={() => setOpen(!open)}
        className="rounded-full gap-1.5"
      >
        <Filter className="w-3.5 h-3.5" />
        Filter
        {selectedTags.length > 0 && (
          <span className="bg-primary-foreground/20 text-primary-foreground text-xs px-1.5 rounded-full">
            {selectedTags.length}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute left-0 top-10 glass-card-strong rounded-2xl p-4 min-w-[200px] shadow-elevated z-50"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground">Filter by tag</p>
              {selectedTags.length > 0 && (
                <button
                  onClick={() => onTagsChange([])}
                  className="text-xs text-primary hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? "default" : "secondary"}
                  className="rounded-full cursor-pointer transition-all hover:scale-105"
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                  {selectedTags.includes(tag) && <X className="w-3 h-3 ml-1" />}
                </Badge>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function useTagFilter(events: any[] | undefined) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const allTags = useMemo(() => {
    if (!events) return [];
    const tags = new Set<string>();
    events.forEach((e) => e.tags?.forEach((t: string) => tags.add(t)));
    return Array.from(tags).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (!events || selectedTags.length === 0) return events;
    return events.filter((e) =>
      selectedTags.some((t) => e.tags?.includes(t))
    );
  }, [events, selectedTags]);

  return { allTags, selectedTags, setSelectedTags, filteredEvents };
}
