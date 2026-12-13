import { Bell } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useHasUnreadActivity } from "@/hooks/useActivityFeed";
import { cn } from "@/lib/utils";
import "./NotificationBell.css";

/** The notifications link: a bell with a blue dot while something new has happened. */
export default function NotificationBell({ className = "otc-bell" }: { className?: string }) {
  const { session } = useAuth();
  const { pathname } = useLocation();
  const unread = useHasUnreadActivity();

  if (!session) return null;
  const active = pathname.startsWith("/app/notifications");

  return (
    <Link
      to="/app/notifications"
      className={cn(className, active && "is-active")}
      aria-label={unread ? "Notifications, new activity" : "Notifications"}
      title="Notifications"
    >
      <Bell className="otc-bell-icon" strokeWidth={1.6} />
      {unread && <span className="otc-bell-dot" aria-hidden="true" />}
    </Link>
  );
}
