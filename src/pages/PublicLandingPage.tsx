import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function PublicLandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      node.style.setProperty("--otc-parallax-x", currentX.toFixed(4));
      node.style.setProperty("--otc-parallax-y", currentY.toFixed(4));
      rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      targetX = (nx - 0.5) * 2;
      targetY = (ny - 0.5) * 2;
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    rafId = window.requestAnimationFrame(tick);
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className="otc-hero-root">
      <div className="otc-stars-layer otc-stars-back" />
      <div className="otc-stars-layer otc-stars-mid" />
      <div className="otc-stars-layer otc-stars-front" />
      <div className="otc-night-glow" />

      <main className="otc-hero-shell">
        <section className="otc-hero-left">
          <h1 className="otc-hero-title">Our Time Capsule</h1>
        </section>

        <section className="otc-hero-right">
          <article className="otc-hero-card">
            <p className="otc-hero-copy">
              Our Time Capsule is a private digital space for preserving meaningful memories,
              shared stories, and emotional moments.
            </p>
            <p className="otc-hero-copy otc-hero-copy-soft">
              Keep love, friendship, and the chapters you cherish in one quiet place you can
              revisit through time.
            </p>
            <div className="otc-hero-action">
              <Link to="/auth">
                <Button className="otc-hero-button">Explore the App</Button>
              </Link>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
