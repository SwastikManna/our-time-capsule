import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  CalendarDays,
  LogOut,
  OctagonAlert,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import "./ProfileChip.css";

type ProfileLike = {
  avatar_url?: string | null;
  display_name?: string | null;
  full_name?: string | null;
  email?: string | null;
};

const SETTINGS_ITEMS: { section: string; label: string; icon: LucideIcon }[] = [
  { section: "members", label: "Members & Invites", icon: Users },
  { section: "danger", label: "Danger Zone", icon: OctagonAlert },
];

/**
 * The signed-in person's picture and name. Clicking it opens their profile page.
 * Hovering shows a menu. Inside a capsule it lists that capsule's settings, labelled with the capsule's name.
 * Everywhere else (landing page, account pages) it only has Profile, Calendar and Sign Out.
 * It shows their own saved avatar first, then the photo from their Google account, then their initial.
 */
export default function ProfileChip({ compact = false }: { compact?: boolean }) {
  const { session, user, profile, activeCapsule, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  if (!session || !user) return null;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fromMeta = (key: string) => (typeof meta[key] === "string" ? (meta[key] as string) : "");
  const saved = (profile ?? {}) as ProfileLike;

  const avatar = saved.avatar_url || fromMeta("avatar_url") || fromMeta("picture");
  const name =
    saved.display_name ||
    saved.full_name ||
    fromMeta("full_name") ||
    fromMeta("name") ||
    (saved.email ?? user.email ?? "").split("@")[0] ||
    "Me";
  const email = saved.email ?? user.email ?? "";
  const showImage = !!avatar && avatar !== failedUrl;
  // The active capsule is remembered between visits, so the route (not just activeCapsule) says if we are inside one.
  const insideCapsule = !!activeCapsule && pathname.startsWith("/capsule/");

  const openNow = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const closeSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  const itemClass =
    "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[#fbeedd] hover:bg-white/10";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
          onClick={(event) => {
            // A click goes straight to the profile page instead of toggling the menu.
            event.preventDefault();
            clearTimeout(closeTimer.current);
            setOpen(false);
            navigate("/app/profile");
          }}
          className={`otc-chip${compact ? " otc-chip-compact" : ""}${open ? " is-active" : ""}`}
          aria-label={`Open ${name}'s profile`}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <span className="otc-chip-avatar">
            {showImage ? (
              <img src={avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(avatar)} />
            ) : (
              <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
            )}
          </span>
          {!compact && <span className="otc-chip-name">{name}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        onMouseEnter={openNow}
        onMouseLeave={closeSoon}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-64 border-white/15 bg-[rgba(14,8,28,0.94)] p-2 text-[#fbeedd] backdrop-blur-md"
      >
        <div className="px-3 pb-2 pt-1">
          <p className="truncate font-display text-lg leading-tight">{name}</p>
          {email && <p className="truncate text-xs opacity-65">{email}</p>}
        </div>
        <div className="my-1 h-px bg-white/15" />
        <Link to="/app/profile" className={itemClass} onClick={() => setOpen(false)}>
          <UserRound className="h-4 w-4" /> My Profile
        </Link>
        {insideCapsule && activeCapsule ? (
          <>
            <p className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-[0.18em] opacity-60">Capsule Settings</p>
            <p
              className="mx-3 mb-1 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs"
              title={activeCapsule.name}
            >
              <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#f0c58f]" aria-hidden="true" />
              <span className="truncate">{activeCapsule.name}</span>
            </p>
            {SETTINGS_ITEMS.map(({ section, label, icon: Icon }) => (
              <button
                key={section}
                type="button"
                className={itemClass}
                onClick={() => {
                  setOpen(false);
                  navigate(`/capsule/${activeCapsule.id}/settings?section=${section}`);
                }}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
            <Link
              to={`/capsule/${activeCapsule.id}/calendar`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              <CalendarDays className="h-4 w-4" /> Calendar
            </Link>
          </>
        ) : (
          <button
            type="button"
            className={itemClass}
            onClick={() => {
              setOpen(false);
              toast("Join or create a capsule to see its calendar");
            }}
          >
            <CalendarDays className="h-4 w-4" /> Calendar
          </button>
        )}
        <div className="my-1 h-px bg-white/15" />
        <button
          type="button"
          className={itemClass}
          onClick={() => {
            setOpen(false);
            void signOut();
          }}
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </PopoverContent>
    </Popover>
  );
}
