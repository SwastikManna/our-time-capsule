import { CloudSun, Moon, Palette, Pencil, Sparkles, SunMedium } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMood } from "@/hooks/useMood";
import { useAuth } from "@/hooks/useAuth";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const moods = [
  {
    id: "soft-love" as const,
    label: "Rose Glow",
    desc: "Warm pink bloom",
    icon: Sparkles,
    iconClass: "text-pink-400",
  },
  {
    id: "azure-skies" as const,
    label: "Azure Skies",
    desc: "Clear blue glow",
    icon: CloudSun,
    iconClass: "text-sky-400",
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

export default function MoodSelector({ textColor }: { textColor?: string | null }) {
  const { activeCapsule, isCapsuleOwner } = useAuth();
  const { mood, setMood } = useMood();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const capsuleType = activeCapsule?.type ?? "couple";
  const orderedMoods =
    capsuleType === "group"
      ? [...moods].sort((a, b) => {
          const rank = (id: string) => {
            if (id === "azure-skies") return 0;
            if (id === "soft-love") return 1;
            return 2;
          };
          return rank(a.id) - rank(b.id);
        })
      : [...moods].sort((a, b) => {
          const rank = (id: string) => {
            if (id === "soft-love") return 0;
            if (id === "azure-skies") return 1;
            return 2;
          };
          return rank(a.id) - rank(b.id);
        });

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        className="rounded-full"
        style={textColor ? { color: textColor } : undefined}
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
            {orderedMoods.map((m) => {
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
            {isCapsuleOwner && (
              <>
                <div className="my-2 h-px bg-border/70" />
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate(activeCapsule ? `/capsule/${activeCapsule.id}/customize` : "/app/capsules");
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all text-sm ${
                    mood === "custom"
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-background/70 border border-border/60 flex items-center justify-center shadow-sm">
                    <Pencil className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Custom</p>
                    <p className="text-[10px] text-muted-foreground">Build your own theme</p>
                  </div>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
