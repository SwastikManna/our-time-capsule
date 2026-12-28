import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Event } from "@/hooks/useEvents";
import "./CalendarPanel.css";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function eventDay(date: Date) {
  // event_date is a plain date (yyyy-MM-dd); compare by local calendar day.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Month calendar with a dot on every day that has memories. Picking a day
 *  lists that day's memories below (clicking one opens it). */
export default function CalendarPanel({
  events,
  onOpen,
  initialMonth,
  onMonthChange,
}: {
  events: Event[];
  onOpen: (event: Event) => void;
  initialMonth?: Date;
  onMonthChange?: (date: Date) => void;
}) {
  const [viewMonth, setViewMonth] = useState(() =>
    initialMonth ? startOfMonth(initialMonth) : startOfMonth(new Date())
  );
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, Event[]>();
    for (const event of events) {
      const key = dayKey(eventDay(new Date(event.event_date)));
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(viewMonth)),
        end: endOfWeek(endOfMonth(viewMonth)),
      }),
    [viewMonth]
  );

  const moveMonth = (delta: number) => {
    const next = addMonths(viewMonth, delta);
    setViewMonth(next);
    onMonthChange?.(next);
  };

  const jumpToToday = () => {
    const today = new Date();
    setViewMonth(startOfMonth(today));
    onMonthChange?.(startOfMonth(today));
    setSelectedDay(today);
  };

  const selectedEvents = selectedDay ? eventsByDay.get(dayKey(selectedDay)) ?? [] : [];
  const today = new Date();

  return (
    <div className="otc-cal">
      <div className="otc-cal-head">
        <button
          type="button"
          className="otc-cal-nav"
          onClick={() => moveMonth(-1)}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" className="otc-cal-title" onClick={jumpToToday} title="Jump to today">
          {format(viewMonth, "MMMM yyyy")}
        </button>
        <button
          type="button"
          className="otc-cal-nav"
          onClick={() => moveMonth(1)}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="otc-cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="otc-cal-grid">
        {days.map((day) => {
          const key = dayKey(day);
          const dayEvents = eventsByDay.get(key) ?? [];
          const inMonth = isSameMonth(day, viewMonth);
          const isToday = isSameDay(day, today);
          const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;
          return (
            <button
              key={key}
              type="button"
              className={cn(
                "otc-cal-day",
                !inMonth && "is-outside",
                isToday && "is-today",
                isSelected && "is-selected"
              )}
              onClick={() => setSelectedDay(day)}
              aria-label={`${format(day, "MMMM d, yyyy")}${dayEvents.length ? `, ${dayEvents.length} ${dayEvents.length === 1 ? "memory" : "memories"}` : ""}`}
              aria-pressed={isSelected}
            >
              <span className="otc-cal-day-num">{format(day, "d")}</span>
              {dayEvents.length > 0 && (
                <span className="otc-cal-dots" aria-hidden="true">
                  {dayEvents.slice(0, 3).map((event) => (
                    <span key={event.id} className="otc-cal-dot" />
                  ))}
                  {dayEvents.length > 3 && <span className="otc-cal-dot otc-cal-dot-more" />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {selectedDay ? (
          <motion.div
            key={dayKey(selectedDay)}
            className="otc-cal-detail"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <p className="otc-cal-detail-title">{format(selectedDay, "EEEE, MMM d, yyyy")}</p>
            {selectedEvents.length === 0 ? (
              <p className="otc-cal-empty">No memories on this day yet.</p>
            ) : (
              <ul className="otc-cal-events">
                {selectedEvents.map((event) => {
                  const photo = event.images?.[0]?.url;
                  return (
                    <li key={event.id}>
                      <button type="button" className="otc-cal-event" onClick={() => onOpen(event)}>
                        {photo ? (
                          <img src={photo} alt="" loading="lazy" />
                        ) : (
                          <span className="otc-cal-event-blank" aria-hidden="true">
                            <Heart className="h-4 w-4" strokeWidth={1.4} />
                          </span>
                        )}
                        <span className="otc-cal-event-texts">
                          <span className="otc-cal-event-name">{event.title}</span>
                          {event.description && <span className="otc-cal-event-desc">{event.description}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        ) : (
          <p className="otc-cal-empty otc-cal-hint">Pick a day to see its memories.</p>
        )}
      </AnimatePresence>
    </div>
  );
}
