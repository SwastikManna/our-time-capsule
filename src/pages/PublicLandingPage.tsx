import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import { useEvents } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { AnimatedHourglass, DaisyPhoto, SunsetPhoto } from "@/components/LandingArt";
import IntroSplash from "@/components/IntroSplash";
import "./PublicLandingPage.css";

type MemoryPhoto = { url: string; title: string };

function delay(seconds: number): CSSProperties {
  return { ["--d" as string]: `${seconds}s` } as CSSProperties;
}

function AnimatedLine({ text, start = 0, className = "" }: { text: string; start?: number; className?: string }) {
  let index = start;
  return (
    <span className={`lp-line ${className}`} aria-hidden="true">
      {text.split(" ").map((word, wordIndex) => (
        <span className="lp-word" key={`${word}-${wordIndex}`}>
          {word.split("").map((char) => {
            const i = index++;
            return (
              <span className="lp-letter" style={{ ["--i" as string]: i } as CSSProperties} key={i}>
                {char}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

function Polaroid({
  className,
  photo,
  fallback,
  caption,
}: {
  className: string;
  photo?: MemoryPhoto;
  fallback: ReactNode;
  caption: string;
}) {
  const [broken, setBroken] = useState(false);
  const usingMemory = !!photo && !broken;

  return (
    <figure className={`lp-polaroid ${className}`}>
      <span className="lp-tape" aria-hidden="true" />
      <div className="lp-photo">
        {photo && !broken ? (
          <img src={photo.url} alt={photo.title} loading="lazy" onError={() => setBroken(true)} />
        ) : (
          fallback
        )}
      </div>
      <figcaption>{photo && usingMemory ? photo.title : caption}</figcaption>
    </figure>
  );
}

export default function PublicLandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const { data: events } = useEvents();
  const { session, memberships } = useAuth();

  // Where the landing buttons send people:
  // signed out -> sign in; signed in without a capsule -> create/join; otherwise -> their capsules.
  const isSignedIn = !!session;
  const hasCapsule = memberships.length > 0;
  const primaryTo = !isSignedIn ? "/auth" : hasCapsule ? "/app/capsules" : "/app/capsules/new";
  const primaryLabel = !isSignedIn
    ? "Sign In to Explore"
    : hasCapsule
      ? "Open My Capsules"
      : "Create Your Capsule";

  // Signed-in visitors with saved memories see their own photos; everyone else sees the defaults.
  const memoryPhotos = useMemo<MemoryPhoto[]>(() => {
    if (!events?.length) return [];
    const sorted = [...events].sort(
      (a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime(),
    );
    const photos: MemoryPhoto[] = [];
    for (const event of sorted) {
      const url = event.images?.[0]?.url;
      if (url) photos.push({ url, title: event.title });
      if (photos.length >= 2) break;
    }
    return photos;
  }, [events]);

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
    <div ref={rootRef} className={`lp-root${ready ? " lp-ready" : ""}`}>
      <IntroSplash onReveal={() => setReady(true)} />

      <div className="lp-bg" aria-hidden="true" />
      <div className="lp-stars" aria-hidden="true" />
      <div className="lp-shoot" aria-hidden="true" />
      <div className="lp-shade" aria-hidden="true" />

      <header className="lp-header">
        <Link to="/landing" className="lp-logo">
          <span className="lp-logo-icon">
            <AnimatedHourglass />
          </span>
          <span>Our Time Capsule</span>
        </Link>
        <span className="lp-rule" aria-hidden="true" />
        <nav className="lp-nav" aria-label="Main">
          <Heart className="lp-nav-heart" strokeWidth={1.5} aria-hidden="true" />
          <Link to={primaryTo}>Explore</Link>
          <Link to={primaryTo}>Our Moments</Link>
          <Link to={primaryTo}>Add Memory</Link>
        </nav>
      </header>

      <main className="lp-main">
        <section className="lp-left">
          <p className="lp-eyebrow lp-reveal" style={delay(0.05)}>
            Our Time Capsule
          </p>

          <div className="lp-title-wrap lp-reveal" style={delay(0.15)}>
            <h1 className="lp-title" aria-label="Our Time Capsule">
              <AnimatedLine text="Our Time" />
              <AnimatedLine text="Capsule" start={8} className="lp-line-2" />
            </h1>
            <svg className="lp-swirl" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="lp-swirl-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fff1dc" />
                  <stop offset="100%" stopColor="#e2a269" />
                </linearGradient>
              </defs>
              <path
                d="M 66 22 C 100 0, 116 50, 98 78 C 86 98, 52 102, 34 96"
                fill="none"
                stroke="url(#lp-swirl-grad)"
                strokeWidth="1.6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <Heart className="lp-title-heart" strokeWidth={1.6} aria-hidden="true" />
          </div>

          <p className="lp-sub lp-reveal" style={delay(0.35)}>
            A little corner for our memories,
            <br />
            our stories, and everything in between.
          </p>
          <span className="lp-flourish lp-reveal" style={delay(0.45)} aria-hidden="true" />

          <Link to={primaryTo} className="lp-cta lp-reveal" style={delay(0.55)}>
            <span>{primaryLabel}</span>
            <ArrowRight className="lp-cta-arrow" strokeWidth={1.6} />
          </Link>

          {isSignedIn && !hasCapsule && (
            <Link to="/app/capsules/join" className="lp-cta lp-reveal" style={delay(0.65)}>
              <span>Join with an Invite Code</span>
              <ArrowRight className="lp-cta-arrow" strokeWidth={1.6} />
            </Link>
          )}
        </section>

        <section className="lp-right">
          <div className="lp-card-wrap lp-reveal" style={delay(0.3)}>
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

            <Polaroid
              className="lp-polaroid-top"
              photo={memoryPhotos[0]}
              fallback={<SunsetPhoto />}
              caption="golden hour"
            />
            <Polaroid
              className="lp-polaroid-bottom"
              photo={memoryPhotos[1]}
              fallback={<DaisyPhoto />}
              caption="wildflowers"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
