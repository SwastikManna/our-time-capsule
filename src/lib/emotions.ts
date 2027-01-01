import {
  Coffee,
  Compass,
  Heart,
  Laugh,
  Leaf,
  Moon,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";

export type EmotionId =
  | "joy"
  | "tender"
  | "nostalgic"
  | "cozy"
  | "adventurous"
  | "silly"
  | "peaceful"
  | "proud";

export type EmotionDef = {
  id: EmotionId;
  label: string;
  icon: LucideIcon;
};

/** The palette of feelings a photo can carry. Stored as ids so labels/icons can evolve. */
export const EMOTIONS: EmotionDef[] = [
  { id: "joy", label: "Joy", icon: Sparkles },
  { id: "tender", label: "Tender", icon: Heart },
  { id: "nostalgic", label: "Nostalgic", icon: Moon },
  { id: "cozy", label: "Cozy", icon: Coffee },
  { id: "adventurous", label: "Adventurous", icon: Compass },
  { id: "silly", label: "Silly", icon: Laugh },
  { id: "peaceful", label: "Peaceful", icon: Leaf },
  { id: "proud", label: "Proud", icon: Trophy },
];

export function getEmotion(id: string | null | undefined): EmotionDef | null {
  if (!id) return null;
  return EMOTIONS.find((emotion) => emotion.id === id) ?? null;
}
