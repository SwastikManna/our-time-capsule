import { Link } from "react-router-dom";
import { CalendarDays, Clock, Heart, Play, Plus, Shuffle } from "lucide-react";
import { AnimatedHourglass } from "@/components/LandingArt";
import CapsulesMenu from "@/components/CapsulesMenu";
import "./CapsuleSidebar.css";

function Divider() {
  return (
    <div className="otc-side-divider" aria-hidden="true">
      <svg viewBox="0 0 10 10">
        <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" />
      </svg>
    </div>
  );
}

/** The capsule's own menu, shown beside the memories: name, the main places, and a capsule switcher. */
export default function CapsuleSidebar({
  capsuleBase,
  isGroup,
  onSurprise,
  onSlideshow,
  canSurprise,
}: {
  capsuleBase: string;
  isGroup: boolean;
  onSurprise: () => void;
  onSlideshow: () => void;
  canSurprise: boolean;
}) {
  return (
    <aside className="otc-side" aria-label="Capsule menu">
      <div className="otc-side-brand">
        <span className="otc-side-glass" aria-hidden="true">
          <svg className="otc-side-orbit" viewBox="0 0 100 56">
            <ellipse cx="50" cy="28" rx="48" ry="20" />
            <circle cx="94" cy="20" r="2.2" />
          </svg>
          <AnimatedHourglass />
        </span>
        <p className="otc-side-name">Our Time Capsule</p>
      </div>

      <Divider />

      <nav className="otc-side-nav">
        <Link to={`${capsuleBase}/add`} className="otc-side-item otc-side-primary">
          <Plus className="otc-side-icon" strokeWidth={1.6} aria-hidden="true" />
          Add Memory
        </Link>
        <Link to={`${capsuleBase}/timeline`} className="otc-side-item">
          <Clock className="otc-side-icon" strokeWidth={1.5} aria-hidden="true" />
          Timeline
        </Link>
        <Link to={`${capsuleBase}/calendar`} className="otc-side-item">
          <CalendarDays className="otc-side-icon" strokeWidth={1.5} aria-hidden="true" />
          Calendar
        </Link>
        <button type="button" className="otc-side-item" onClick={onSlideshow} disabled={!canSurprise}>
          <Play className="otc-side-icon" strokeWidth={1.5} aria-hidden="true" />
          Slideshow
        </button>
        <button type="button" className="otc-side-item" onClick={onSurprise} disabled={!canSurprise}>
          <Shuffle className="otc-side-icon" strokeWidth={1.5} aria-hidden="true" />
          Surprise me
        </button>
      </nav>

      <Divider />

      <div className="otc-side-foot">
        <CapsulesMenu variant="pill" />
        <p className="otc-side-tagline">
          {isGroup ? "Stories we share" : "Memories for a lifetime"}
          <Heart className="otc-side-tag-heart" aria-hidden="true" />
        </p>
      </div>
    </aside>
  );
}
