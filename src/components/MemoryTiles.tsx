import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { ArrowUp, Heart, Plus, Sparkles } from "lucide-react";
import type { Event } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import { useCapsuleMembers } from "@/hooks/useCapsuleMembers";
import { buildVoices } from "@/lib/voices";
import EmotionChip from "@/components/EmotionChip";
import MemberAvatar from "@/components/MemberAvatar";
import "./MemoryTiles.css";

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
 * fill the width, and the order stays newest first. Rows aim for a comfortable, clearly visible height.
 */
function justify(events: Event[], ratios: Record<string, number>, width: number): Placed[][] {
  if (width <= 0) return [];
  const target = Math.max(150, Math.min(215, width / 4.4));
  const rows: Placed[][] = [];
  let current: { event: Event; ratio: number }[] = [];
  let ratioSum = 0;

  const flush = (stretch: boolean) => {
    if (current.length === 0) return;
    const usable = width - GAP * (current.length - 1);
    let height = usable / ratioSum;
    // A short last row is not blown up to fill the width; it stays a sensible size.
    if (!stretch) height = Math.min(height, target * 1.35);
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
  const { user } = useAuth();
  const { data: members } = useCapsuleMembers();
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

  const rows = useMemo(() => justify(sorted, ratios, gridWidth), [sorted, ratios, gridWidth]);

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
                const cover = event.images?.[0];
                const photo = cover?.url;
                const extra = (event.images?.length ?? 0) - 1;
                const voices = buildVoices(event, members, user?.id);
                const waiting = voices.filter((voice) => voice.isPending).length;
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
                    {cover?.emotion && (
                      <EmotionChip emotion={cover.emotion} size="sm" className="otc-tile-emotion" />
                    )}
                    {extra > 0 && <span className="otc-tile-more">+{extra}</span>}
                    {voices.length > 1 && (
                      <span
                        className="otc-tile-voices"
                        title={voices
                          .map((voice) => `${voice.name}${voice.isPending ? " (waiting)" : ""}`)
                          .join(" · ")}
                      >
                        <span className="otc-tile-avatars">
                          {voices.slice(0, 4).map((voice) => (
                            <MemberAvatar
                              key={voice.userId}
                              person={voice.profile}
                              name={voice.name}
                              size="xs"
                              pending={voice.isPending}
                            />
                          ))}
                        </span>
                        {waiting > 0 && <span className="otc-tile-waiting">{waiting} waiting</span>}
                      </span>
                    )}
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
