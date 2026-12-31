import type { MoodTheme } from "@/hooks/useMood";

/**
 * Background/foreground for the bookmark tabs (MEMBERS and Customize), derived
 * from the active theme so the tabs always read as part of the capsule's palette
 * (Crimson → crimson, Azure → blue, …). Preset gradients match the navbar
 * gradients in CapsuleHeader.css; Custom uses the capsule's own navbar colour.
 */
export function moodChrome(mood: MoodTheme): { tabBackground: string; tabForeground: string } {
  switch (mood) {
    case "twilight-reverie":
      return {
        tabBackground: "linear-gradient(135deg, hsl(258 42% 30%), hsl(275 40% 22%))",
        tabForeground: "#ffffff",
      };
    case "azure-skies":
      return {
        tabBackground: "linear-gradient(135deg, hsl(207 68% 38%), hsl(217 72% 32%))",
        tabForeground: "#ffffff",
      };
    case "golden-memories":
      return {
        tabBackground: "linear-gradient(135deg, hsl(42 72% 42%), hsl(28 78% 32%))",
        tabForeground: "#fff7e8",
      };
    case "night-nostalgia":
      return {
        tabBackground: "linear-gradient(135deg, hsl(252 42% 20%), hsl(222 48% 13%))",
        tabForeground: "#ffffff",
      };
    case "crimson-velvet":
      return {
        tabBackground: "linear-gradient(135deg, hsl(352 52% 27%), hsl(342 50% 19%))",
        tabForeground: "#ffffff",
      };
    case "custom":
      return {
        tabBackground: "var(--capsule-navbar-color)",
        tabForeground: "var(--capsule-navbar-text-color, #ffffff)",
      };
    default:
      // soft-love (Rose Glow)
      return {
        tabBackground: "linear-gradient(135deg, hsl(332 62% 44%), hsl(318 60% 36%))",
        tabForeground: "#ffffff",
      };
  }
}
