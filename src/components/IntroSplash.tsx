import { useCallback, useEffect, useRef, useState } from "react";
import "./IntroSplash.css";

const SEEN_KEY = "otc-intro-seen";
const FADE_MS = 1100;

type Phase = "loading" | "showing" | "fading" | "done";

function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage can be unavailable; the intro just plays again next time */
  }
}

function holdTime() {
  const reduced =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return reduced ? 1500 : 3000;
}

/**
 * Full-screen intro shown when the link is first opened. It fades away to reveal the landing page.
 * The artwork lives at /public/splash.jpg. If that file is missing or slow, the intro is skipped.
 */
export default function IntroSplash({ onReveal }: { onReveal: () => void }) {
  const [phase, setPhase] = useState<Phase>(() => (alreadySeen() ? "done" : "loading"));
  const revealRef = useRef(onReveal);
  const revealedRef = useRef(false);
  revealRef.current = onReveal;

  const skip = useCallback(() => {
    setPhase((current) => (current === "loading" || current === "showing" ? "fading" : current));
  }, []);

  // Preload the artwork before showing anything.
  useEffect(() => {
    if (phase !== "loading") return;
    let cancelled = false;
    const img = new Image();
    const giveUp = window.setTimeout(() => {
      if (!cancelled) setPhase("fading");
    }, 4000);
    img.onload = () => {
      if (cancelled) return;
      window.clearTimeout(giveUp);
      setPhase("showing");
    };
    img.onerror = () => {
      if (cancelled) return;
      window.clearTimeout(giveUp);
      setPhase("done");
    };
    img.src = "/splash.jpg";
    return () => {
      cancelled = true;
      window.clearTimeout(giveUp);
    };
  }, [phase]);

  // Hold the artwork on screen for a moment, then fade.
  useEffect(() => {
    if (phase !== "showing") return;
    const timer = window.setTimeout(() => setPhase("fading"), holdTime());
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "fading") return;
    markSeen();
    const timer = window.setTimeout(() => setPhase("done"), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Tell the landing page when its own entrance animations can start.
  useEffect(() => {
    if ((phase === "fading" || phase === "done") && !revealedRef.current) {
      revealedRef.current = true;
      revealRef.current();
    }
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div className={`otc-splash otc-splash-${phase}`} onClick={skip} role="presentation">
      <div className="otc-splash-art" aria-hidden="true" />
      <button
        type="button"
        className="otc-splash-skip"
        onClick={(event) => {
          event.stopPropagation();
          skip();
        }}
      >
        Skip
      </button>
    </div>
  );
}
