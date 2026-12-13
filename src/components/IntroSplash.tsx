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
 * Full-screen intro shown when the link is first opened: the landing page's own background with only the
 * logo in the exact centre, then a fade into the real page. The logo is a separate image (/splash-logo.png),
 * so it stays centred and the same relative size on every screen. If it is missing or slow, the intro is skipped.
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
    const giveUp = window.setTimeout(() => {
      if (!cancelled) setPhase("fading");
    }, 4000);
    // The logo is required. The landing background is the same image the page shows, so it is usually cached already.
    const load = (src: string, required: boolean) =>
      new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => (required ? reject(new Error(src)) : resolve());
        img.src = src;
      });
    Promise.all([load("/splash-logo.png", true), load("/landing-bg.png", false)]).then(
      () => {
        if (cancelled) return;
        window.clearTimeout(giveUp);
        setPhase("showing");
      },
      () => {
        if (cancelled) return;
        window.clearTimeout(giveUp);
        setPhase("done");
      },
    );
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
      {/* Same layers as the landing page, so the fade into the real page is seamless. */}
      <div className="lp-bg" aria-hidden="true" />
      <div className="lp-stars" aria-hidden="true" />
      <div className="lp-shade" aria-hidden="true" />
      <div className="otc-splash-logo-wrap">
        <img className="otc-splash-logo" src="/splash-logo.png" alt="Our Time Capsule" draggable={false} />
      </div>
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
