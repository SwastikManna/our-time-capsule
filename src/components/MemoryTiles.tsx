import { useEffect, useMemo, useRef, useState } from "react";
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

const GAP = 12;
const DEFAULT_RATIO = 1.5;
const MIN_RATIO = 0.45;
const MAX_RATIO = 4;

/** Reads each memory's first photo to learn its shape (width / height). Unknown ones use a typical 3:2 until loaded. */
function usePhotoRatios(events: Event[]) {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const requested = useRef(new Set<string>());
  const pending = useRef<Record<string, number>>({});
  const flushTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    for (const event of events) {
      const url = event.images?.[0]?.url;
      if (!url || requested.current.has(event.id)) continue;
      requested.current.add(event.id);
      const img = new Image();
      img.onload = () => {
        pending.current[event.id] = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : DEFAULT_RATIO;
        // Batch several loads into one re-layout so the tiles don't jump around one by one.
        clearTimeout(flushTimer.current);
        flushTimer.current = setTimeout(() => {
          const batch = pending.current;
          pending.current = {};
          setRatios((previous) => ({ ...previous, ...batch }));
        }, 120);
      };
      img.src = url;
    }
  }, [events]);

  useEffect(() => () => clearTimeout(flushTimer.current), []);
  return ratios;
}

type Placed = { event: Event; width: number; height: number };

/**
 * Justified rows, like Google Photos: every photo keeps its own shape, each row is stretched to exactly
 * fill the width, and the order stays newest first. `perRow` sets roughly how many typical photos fit a row.
 */
function justify(events: Event[], ratios: Record<string, number>, width: number, perRow: number): Placed[][] {
  if (width <= 0) return [];
  const target = (width - GAP * (perRow - 1)) / (perRow * 1.4);
  const rows: Placed[][] = [];
  let current: { event: Event; ratio: number }[] = [];
  let ratioSum = 0;

  const flush = (stretch: boolean) => {
    if (current.length === 0) return;
    const usable = width - GAP * (current.length - 1);
    let height = usable / ratioSum;
    // A short last row keeps its natural height instead of being blown up.
    if (!stretch && height > target * 1.35) height = target;
    rows.push(current.map(({ event, ratio }) => ({ event, width: ratio * height, height })));
    current = [];
    ratioSum = 0;
  };

  for (const event of events) {
    const raw = event.images?.[0]?.url ? ratios[event.id] ?? DEFAULT_RATIO : 1.25;
    const ratio = Math.min(Math.max(raw, MIN_RATIO), MAX_RATIO);
    current.push({ event, ratio });
    ratioSum += ratio;
    if (ratioSum * target + GAP * (current.length - 1) >= width) flush(true);
  }
  flush(false);
  return rows;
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
  const ratios = usePhotoRatios(events);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [gridWidth, setGridWidth] = useState(0);

  useEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setGridWidth(Math.floor(node.clientWidth)));
    observer.observe(node);
    setGridWidth(Math.floor(node.clientWidth));
    return () => observer.disconnect();
  }, [events.length]);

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

  const rows = useMemo(() => justify(sorted, ratios, gridWidth, effective), [sorted, ratios, gridWidth, effective]);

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
        <div ref={gridRef} className="otc-tiles-rows">
          {rows.map((row, rowIndex) => (
            <div key={rowIndex} className="otc-tiles-row" style={{ height: row[0].height }}>
              {row.map(({ event, width, height }, index) => {
                const photo = event.images?.[0]?.url;
                const extra = (event.images?.length ?? 0) - 1;
                return (
                  <motion.button
                    key={event.id}
                    type="button"
                    className="otc-tile"
                    style={{ width, height }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(rowIndex * 3 + index, 14) * 0.03, duration: 0.4 }}
                    onClick={() => onOpen(event)}
                  >
                    {photo ? (
                      <img src={photo} alt="" loading="lazy" />
                    ) : (
                      <span className="otc-tile-blank" aria-hidden="true">
                        <Heart strokeWidth={1.3} />
                      </span>
                    )}
                    {extra > 0 && <span className="otc-tile-more">+{extra}</span>}
                    <span className="otc-tile-caption">
                      <span className="otc-tile-date">{format(new Date(event.event_date), "MMM d, yyyy")}</span>
                      <span className="otc-tile-name">{event.title}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
