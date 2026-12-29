import type { MoodTheme } from "@/hooks/useMood";
import azureDreams from "@/assets/themes/azure-dreams.jpg";
import roseGlow from "@/assets/themes/rose-glow.jpg";
import goldenHour from "@/assets/themes/golden-hour.jpg";
import midnightWhispers from "@/assets/themes/midnight-whispers.jpg";
import crimsonRomance from "@/assets/themes/crimson-romance.jpg";
import groupTwilightReverie from "@/assets/themes/group-twilight-reverie.jpg";
import groupAzureDreams from "@/assets/themes/group-azure-dreams.jpg";
import groupRoseGlow from "@/assets/themes/group-rose-glow.jpg";
import groupGoldenHour from "@/assets/themes/group-golden-hour.jpg";
import groupMidnightWhispers from "@/assets/themes/group-midnight-whispers.jpg";
import groupCrimsonRomance from "@/assets/themes/group-crimson-romance.jpg";

/**
 * Background artwork for each preset mood on couple capsules.
 * Twilight Reverie deliberately has no entry here: it keeps the capsule's
 * original hero artwork, and Custom keeps the couple's own uploaded image.
 */
export const PRESET_THEME_BACKGROUNDS: Partial<Record<MoodTheme, string>> = {
  "soft-love": roseGlow,
  "azure-skies": azureDreams,
  "golden-memories": goldenHour,
  "night-nostalgia": midnightWhispers,
  "crimson-velvet": crimsonRomance,
};

export const PRESET_THEME_BACKGROUND_LIST: string[] = Object.values(PRESET_THEME_BACKGROUNDS);

/**
 * Background artwork for preset moods on group (friends) capsules.
 * Only the moods with supplied group artwork appear here; the rest keep the
 * group's original hero until their artwork is added.
 */
export const GROUP_PRESET_THEME_BACKGROUNDS: Partial<Record<MoodTheme, string>> = {
  "twilight-reverie": groupTwilightReverie,
  "azure-skies": groupAzureDreams,
  "soft-love": groupRoseGlow,
  "golden-memories": groupGoldenHour,
  "night-nostalgia": groupMidnightWhispers,
  "crimson-velvet": groupCrimsonRomance,
};

export const GROUP_PRESET_THEME_BACKGROUND_LIST: string[] = Object.values(
  GROUP_PRESET_THEME_BACKGROUNDS
);
