import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { ArrowUp, Heart, Plus, Shuffle, Sparkles } from "lucide-react";
import type { Event } from "@/hooks/useEvents";
import "./MemoryTiles.css";

const COLUMN_CHOICES = [2, 3, 4, 5, 6];
const COLUMNS_KEY = "otc-home-tiles-per-row";

function readColumns() {
  try {
    const saved = Number(localStorage.getItem(COLUMNS_KEY));
    return COLUMN_CHOICES.includes(saved) ? saved : 4;
  } catch {
    return 4;
  }
}

/** Small screens can't fit many tiles in a row, so the chosen number is capped to what fits. */
function useMaxColumns() {
  const compute = () => {
    const width = typeof window === "undefined" ? 1280 : window.innerWidth;
    if (width < 640) return 2;
    if (width < 900) return 3;
    if (width < 1250) return 3;
    if (width < 1450) return 4;
    if (width < 1700) return 5;
    return 6;
  };
  const [max, setMax] = useState(compute);
  useEffect(() => {
    const onResize = () => setMax(compute());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return max;
}

export default function MemoryTiles({
  events,
  addTo,
  isGroup,
  onOpen,
  onExit,
}: {
  events: Event[];
  addTo: string;
  isGroup: boolean;
  onOpen: (event: Event) => void;
  onExit: () => void;
}) {
  const [columns, setColumns] = useState(readColumns);
  const maxColumns = useMaxColumns();
  const effective = Math.min(columns, maxColumns);

  const chooseColumns = (value: number) => {
    setColumns(value);
    try {
      localStorage.setItem(COLUMNS_KEY, String(value));
    } catch {
      /* storage can be unavailable; the choice just isn't remembered */
    }
  };

  // Newest memory first.
  const sorted = useMemo(
    () =>
      [...events].sort(
        (a, b) =>
          new Date(b.event_date).getTime() - new Date(a.event_date).getTime() ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [events],
  );

  const surprise = () => {
    if (sorted.length === 0) return;
    onOpen(sorted[Math.floor(Math.random() * sorted.length)]);
  };

  return (
    <motion.section
      className="otc-tiles-panel"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      aria-label="My memories"
    >
      <header className="otc-tiles-head">
        <div className="otc-tiles-title">
          <Sparkles className="otc-tiles-spark" strokeWidth={1.4} aria-hidden="true" />
          <div>
            <h1>My Memories</h1>
            <p>
              {isGroup ? "Fragments of our shared journey." : "Fragments of our beautiful journey together."}
              {sorted.length > 0 && <span className="otc-tiles-count"> · {sorted.length}</span>}
            </p>
          </div>
        </div>
        <div className="otc-tiles-actions">
          <button type="button" className="otc-tiles-exit" onClick={onExit}>
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            Exit capsule
          </button>
        </div>
      </header>

      <div className="otc-tiles-toolbar">
        <div className="otc-tiles-density" role="group" aria-label="Tiles per row">
          <span>Per row</span>
          {COLUMN_CHOICES.map((value) => (
            <button
              key={value}
              type="button"
              className={value === columns ? "is-on" : undefined}
              aria-pressed={value === columns}
              disabled={value > maxColumns}
              onClick={() => chooseColumns(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <div className="otc-tiles-tools">
          {sorted.length > 1 && (
            <button type="button" className="otc-tiles-ghost" onClick={surprise}>
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              Surprise me
            </button>
          )}
          <Link to={addTo} className="otc-tiles-add">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Memory
          </Link>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="otc-tiles-empty">
          <Heart className="h-8 w-8" strokeWidth={1.3} aria-hidden="true" />
          <p>No memories here yet.</p>
          <Link to={addTo} className="otc-tiles-add">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add the first one
          </Link>
        </div>
      ) : (
        <ul className="otc-tiles-grid" style={{ gridTemplateColumns: `repeat(${effective}, minmax(0, 1fr))` }}>
          {sorted.map((event, index) => {
            const photo = event.images?.[0]?.url;
            return (
              <motion.li
                key={event.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 12) * 0.04, duration: 0.45 }}
              >
                <button type="button" className="otc-tile" onClick={() => onOpen(event)}>
                  <span className="otc-tile-photo">
                    {photo ? (
                      <img src={photo} alt="" loading="lazy" />
                    ) : (
                      <span className="otc-tile-blank" aria-hidden="true">
                        <Heart strokeWidth={1.3} />
                      </span>
                    )}
                  </span>
                  <span className="otc-tile-date">{format(new Date(event.event_date), "MMM d, yyyy")}</span>
                  <span className="otc-tile-name">{event.title}</span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.section>
  );
}
