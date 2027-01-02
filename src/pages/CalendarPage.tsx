import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCustomPageImage } from "@/hooks/useCustomPageImage";
import { useEvents, type Event } from "@/hooks/useEvents";
import { useMood } from "@/hooks/useMood";
import CalendarPanel from "@/components/CalendarPanel";
import EventDetailModal from "@/components/EventDetailModal";
import groupHeroBg from "@/assets/group-hero.jpg";
import { GROUP_PRESET_THEME_BACKGROUNDS, PRESET_THEME_BACKGROUNDS } from "@/lib/presetThemeBackgrounds";
import "./CalendarPage.css";

/** Full calendar view for the capsule: the month grid with memory days dotted,
 *  opening that day's memories. Reached from the profile menu's Calendar item. */
export default function CalendarPage() {
  const { activeCapsule } = useAuth();
  const { data: events } = useEvents();
  const { mood } = useMood();
  const customImage = useCustomPageImage("timeline");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const liveSelectedEvent = selectedEvent
    ? (events ?? []).find((item) => item.id === selectedEvent.id) ?? selectedEvent
    : null;

  if (!activeCapsule) return null;

  const isGroup = activeCapsule.type === "group";
  const background =
    customImage ??
    (mood !== "custom"
      ? isGroup
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ??
    (isGroup ? groupHeroBg : "/capsule-hero.jpg");

  return (
    <div className="otc-calpage">
      <img src={background} alt="" className="otc-calpage-bg" />
      <div className="otc-calpage-shade" aria-hidden="true" />
      <div className="otc-calpage-inner">
        <header className="otc-calpage-head">
          <span className="otc-calpage-icon" aria-hidden="true">
            <CalendarDays />
          </span>
          <div>
            <h1>Calendar</h1>
            <p>Every memory, by the day it happened.</p>
          </div>
          <Link to={`/capsule/${activeCapsule.id}/home`} className="otc-calpage-back">
            Back to Memories
          </Link>
        </header>

        <motion.section
          className="otc-calpage-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Memory calendar"
        >
          <p className="otc-cal-head-title">
            <CalendarDays aria-hidden="true" /> {activeCapsule.name}
          </p>
          <CalendarPanel events={events ?? []} onOpen={setSelectedEvent} />
        </motion.section>
      </div>

      <AnimatePresence>
        {liveSelectedEvent && (
          <EventDetailModal event={liveSelectedEvent} onClose={() => setSelectedEvent(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
