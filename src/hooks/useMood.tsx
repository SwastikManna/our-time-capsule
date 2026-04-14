import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type MoodTheme = "soft-love" | "golden-memories" | "night-nostalgia" | "crimson-velvet";

interface MoodContextType {
  mood: MoodTheme;
  setMood: (mood: MoodTheme) => void;
}

const MoodContext = createContext<MoodContextType>({
  mood: "soft-love",
  setMood: () => {},
});

export const useMood = () => useContext(MoodContext);

const moodClasses: Record<MoodTheme, string> = {
  "soft-love": "",
  "golden-memories": "theme-golden",
  "night-nostalgia": "theme-night",
  "crimson-velvet": "theme-crimson",
};

export function MoodProvider({ children }: { children: ReactNode }) {
  const [mood, setMood] = useState<MoodTheme>(() => {
    return (localStorage.getItem("timecapsule-mood") as MoodTheme) || "soft-love";
  });

  useEffect(() => {
    localStorage.setItem("timecapsule-mood", mood);
    const root = document.documentElement;
    root.classList.remove("theme-golden", "theme-night", "theme-crimson");
    const cls = moodClasses[mood];
    if (cls) root.classList.add(cls);
  }, [mood]);

  return (
    <MoodContext.Provider value={{ mood, setMood }}>
      {children}
    </MoodContext.Provider>
  );
}
