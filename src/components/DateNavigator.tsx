import { useState, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { Event } from "@/hooks/useEvents";

interface DateNavigatorProps {
  events: Event[];
  onDateSelect: (date: Date | undefined) => void;
  selectedDate: Date | undefined;
}

export default function DateNavigator({ events, onDateSelect, selectedDate }: DateNavigatorProps) {
  const [open, setOpen] = useState(false);

  const datesWithMemories = useMemo(() => {
    return events.map((e) => new Date(e.event_date));
  }, [events]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5">
          <CalendarIcon className="w-3.5 h-3.5" />
          {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Jump to date"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            onDateSelect(date);
            setOpen(false);
          }}
          modifiers={{ memory: datesWithMemories }}
          modifiersClassNames={{ memory: "bg-primary/20 text-primary font-bold" }}
          className={cn("p-3 pointer-events-auto")}
        />
        {selectedDate && (
          <div className="px-3 pb-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { onDateSelect(undefined); setOpen(false); }}
              className="w-full text-xs"
            >
              Clear date filter
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
