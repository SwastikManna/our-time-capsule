import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, Hourglass } from "lucide-react";
import "./PublicLandingPage.css";

export default function PublicLandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      node.style.setProperty("--lp-x", ((nx - 0.5) * 2).toFixed(3));
      node.style.setProperty("--lp-y", ((ny - 0.5) * 2).toFixed(3));
    };

    const onLeave = () => {
      node.style.setProperty("--lp-x", "0");
      node.style.setProperty("--lp-y", "0");
    };

    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);

    return () => {
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className="lp-root">
      <div className="lp-bg" aria-hidden="true" />
      <div className="lp-stars" aria-hidden="true" />
      <div className="lp-shoot" aria-hidden="true" />
      <div className="lp-shade" aria-hidden="true" />

      <header className="lp-header">
        <Link to="/" className="lp-logo">
          <Hourglass className="lp-logo-icon" strokeWidth={1.4} />
          <span>Our Time Capsule</span>
        </Link>
        <span className="lp-rule" aria-hidden="true" />
        <nav className="lp-nav" aria-label="Main">
          <Heart className="lp-nav-heart" strokeWidth={1.5} aria-hidden="true" />
          <Link to="/auth">Explore</Link>
          <Link to="/auth">Our Moments</Link>
          <Link to="/auth">Add Memory</Link>
        </nav>
      </header>

      <main className="lp-main">
        <section className="lp-left">
          <p className="lp-eyebrow">Our Time Capsule</p>

          <div className="lp-title-wrap">
            <h1 className="lp-title">
              <span>Our Time</span>
              <span className="lp-title-2">Capsule</span>
            </h1>
            <svg
              className="lp-swirl"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="lp-swirl-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fff1dc" />
                  <stop offset="100%" stopColor="#e2a269" />
                </linearGradient>
              </defs>
              <path
                d="M 60 26 C 98 4, 114 48, 98 72 C 86 90, 60 94, 46 86"
                fill="none"
                stroke="url(#lp-swirl-grad)"
                strokeWidth="1.6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <Heart className="lp-title-heart" strokeWidth={1.6} aria-hidden="true" />
          </div>

          <p className="lp-sub">
            A little corner for our memories,
            <br />
            our stories, and everything in between.
          </p>
          <span className="lp-flourish" aria-hidden="true" />

          <Link to="/auth" className="lp-cta">
            <span>Explore the App</span>
            <ArrowRight className="lp-cta-arrow" strokeWidth={1.6} />
          </Link>
        </section>

        <section className="lp-right">
          <div className="lp-card-wrap">
            <article className="lp-card">
              <Heart className="lp-card-heart" strokeWidth={1.4} aria-hidden="true" />
              <p>
                Our Time Capsule is a private digital space for preserving meaningful memories,
                shared stories, and emotional moments.
              </p>
              <p>
                Keep love, friendship, and the chapters you cherish in one quiet place you can
                revisit through time.
              </p>
              <p className="lp-signature">
                <span>Explore it, together.</span>
                <Heart className="lp-signature-heart" strokeWidth={1.6} aria-hidden="true" />
              </p>
            </article>

            <div className="lp-polaroid lp-polaroid-top" aria-hidden="true">
              <span className="lp-tape" />
              <div className="lp-photo lp-photo-sunset" />
            </div>
            <div className="lp-polaroid lp-polaroid-bottom" aria-hidden="true">
              <span className="lp-tape" />
              <div className="lp-photo lp-photo-flowers" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
