import { getEmotion } from "@/lib/emotions";
import "./EmotionChip.css";

/** A small themed pill showing a photo's emotion. Renders nothing for unknown/empty values. */
export default function EmotionChip({
  emotion,
  size = "md",
  className = "",
}: {
  emotion?: string | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const def = getEmotion(emotion);
  if (!def) return null;
  const Icon = def.icon;
  return (
    <span className={`otc-emotion-chip${size === "sm" ? " is-sm" : ""}${className ? ` ${className}` : ""}`}>
      <Icon aria-hidden="true" />
      <span>{def.label}</span>
    </span>
  );
}
