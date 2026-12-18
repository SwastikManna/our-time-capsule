import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Palette } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMood, type MoodTheme } from "@/hooks/useMood";
import { isPreviewFrame } from "@/lib/themePreview";

const PRESET_THEMES: Array<{ id: MoodTheme; label: string; color: string }> = [
  { id: "twilight-reverie", label: "Twilight Reverie", color: "#5b4390" },
  { id: "soft-love", label: "Rose Glow", color: "#d63384" },
  { id: "azure-skies", label: "Azure Dreams", color: "#1f8ae0" },
  { id: "golden-memories", label: "Golden Hour", color: "#e79a16" },
  { id: "night-nostalgia", label: "Midnight Whispers", color: "#3d377d" },
  { id: "crimson-velvet", label: "Crimson Romance", color: "#b3122f" },
];

/** Floating palette button (bottom-right): opens a small drop-up with the preset
 *  themes and "Your Own World", which leads to the Customize page. */
export default function CustomizeFab() {
  const { activeCapsule, isCapsuleAdmin } = useAuth();
  const { mood, setMood } = useMood();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!activeCapsule || !isCapsuleAdmin) return null;
  if (isPreviewFrame()) return null;
  if (pathname.endsWith("/customize")) return null;

  const itemStyle = (active: boolean) =>
    active
      ? { background: "color-mix(in srgb, var(--capsule-navbar-color) 26%, transparent)" }
      : undefined;

  return (
    <div
      className="fixed bottom-6 right-6 z-50"
      onMouseLeave={() => setOpen(false)}
    >
      {open && (
        <div className="absolute bottom-full right-0 pb-3">
        <div
          className="flex w-56 flex-col gap-1 rounded-2xl border p-2 shadow-elevated"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--capsule-navbar-color) 24%, hsl(var(--card)) 76%), hsl(var(--card) / 0.98))",
            borderColor: "color-mix(in srgb, var(--capsule-navbar-color) 55%, transparent)",
            color: "hsl(var(--card-foreground))",
            backdropFilter: "blur(14px)",
          }}
          role="menu"
          aria-label="Theme"
        >
          <p
            className="px-2 pb-1 pt-1 text-xs font-semibold"
            style={{ color: "color-mix(in srgb, hsl(var(--card-foreground)) 88%, hsl(var(--card)) 12%)" }}
          >
            Theme
          </p>
          {PRESET_THEMES.map((theme) => {
            const active = mood === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                style={{ ...itemStyle(active), fontWeight: active ? 600 : undefined }}
                onClick={() => {
                  setMood(theme.id);
                  setOpen(false);
                }}
              >
                <span
                  className="h-3 w-3 flex-none rounded-full border border-white/40"
                  style={{ background: theme.color }}
                  aria-hidden="true"
                />
                <span className="flex-1">{theme.label}</span>
                {active && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
              </button>
            );
          })}
          <div className="my-1 h-px bg-border/70" aria-hidden="true" />
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
            style={{ ...itemStyle(mood === "custom"), fontWeight: mood === "custom" ? 600 : undefined }}
            onClick={() => {
              setOpen(false);
              navigate(`/capsule/${activeCapsule.id}/customize`);
            }}
          >
            <Palette className="h-4 w-4 flex-none" aria-hidden="true" />
            <span className="flex-1">Your Own World</span>
            {mood === "custom" && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
          </button>
        </div>
        </div>
      )}
      <button
        type="button"
        aria-label="Customize"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Customize"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-14 w-14 items-center justify-center rounded-full shadow-elevated transition-transform hover:-translate-y-0.5"
        style={{
          background: "var(--capsule-navbar-color)",
          color: "var(--capsule-navbar-text-color, #ffffff)",
        }}
      >
        <Palette className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
}
