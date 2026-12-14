import { useState } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useHasUnreadActivity } from "@/hooks/useActivityFeed";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import NotificationsPanel from "@/components/NotificationsPanel";
import { cn } from "@/lib/utils";
import "./NotificationBell.css";

/** The bell, with a blue dot while something new has happened. Clicking it opens the notifications as a popup. */
export default function NotificationBell({ className = "otc-bell" }: { className?: string }) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const unread = useHasUnreadActivity();

  if (!session) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(className, "otc-bell-btn", open && "is-active")}
          aria-label={unread ? "Notifications, new activity" : "Notifications"}
          title="Notifications"
        >
          <Bell className="otc-bell-icon" strokeWidth={1.6} />
          {unread && <span className="otc-bell-dot" aria-hidden="true" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="otc-notif-pop">
        <div className="otc-notif-head">
          <h3>Notifications</h3>
          <p>What’s new across your capsules.</p>
        </div>
        {open && <NotificationsPanel compact />}
      </PopoverContent>
    </Popover>
  );
}
