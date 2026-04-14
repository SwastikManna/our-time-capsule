import { Heart, Moon, Palette, Sparkles, SunMedium } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMood } from "@/hooks/useMood";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

const moods = [
  {
    id: "soft-love" as const,
    label: "Soft Love",
    desc: "Bright pink romance",
    icon: Heart,
    iconClass: "text-pink-400",
  },
  {
    id: "golden-memories" as const,
    label: "Golden Memories",
    desc: "Bright amber warmth",
    icon: SunMedium,
    iconClass: "text-amber-400",
  },
  {
    id: "night-nostalgia" as const,
    label: "Night Nostalgia",
    desc: "Dark romantic mood",
    icon: Moon,
    iconClass: "text-indigo-400",
  },
  {
    id: "crimson-velvet" as const,
    label: "Crimson Velvet",
    desc: "Deep red candlelight",
    icon: Sparkles,
    iconClass: "text-red-500",
  },
];

export default function MoodSelector() {
  const { mood, setMood } = useMood();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        className="rounded-full"
      >
        <Palette className="w-4 h-4" />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            className="absolute right-0 top-12 glass-card-strong rounded-2xl p-3 w-60 shadow-elevated z-50"
          >
            <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Mood Theme</p>
            {moods.map((m) => {
              const Icon = m.icon;

              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setMood(m.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all text-sm ${
                    mood === m.id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-background/70 border border-border/60 flex items-center justify-center shadow-sm">
                    <Icon className={`w-4 h-4 ${m.iconClass}`} />
                  </div>
                  <div>
                    <p className="font-medium">{m.label}</p>
                    <p className="text-[10px] text-muted-foreground">{m.desc}</p>
                  </div>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
