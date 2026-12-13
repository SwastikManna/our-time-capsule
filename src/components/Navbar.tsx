import { Link, useLocation } from "react-router-dom";
import { Heart, Plus, Clock, LayoutGrid, Home, Settings, Layers3 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import MoodSelector from "@/components/MoodSelector";
import ProfileChip from "@/components/ProfileChip";
import { useAuth } from "@/hooks/useAuth";
import { useMood } from "@/hooks/useMood";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type EditablePage = "home" | "timeline" | "gallery" | "add" | "settings";

const links = [
  { route: "home", label: "Home", icon: Home },
  { route: "timeline", label: "Timeline", icon: Clock },
  { route: "gallery", label: "Gallery", icon: LayoutGrid },
  { route: "add", label: "Add Memory", icon: Plus },
];

function readColorMap(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(obj).filter((entry): entry is [string, string] => typeof entry[1] === "string")
  );
}

function routeToPage(pathname: string): EditablePage {
  if (pathname.includes("/timeline")) return "timeline";
  if (pathname.includes("/gallery")) return "gallery";
  if (pathname.includes("/add") || pathname.includes("/edit/")) return "add";
  if (pathname.includes("/settings")) return "settings";
  return "home";
}

export default function Navbar() {
  const { activeCapsule } = useAuth();
  const { mood } = useMood();
  const { pathname } = useLocation();
  const capsuleBase = activeCapsule ? `/capsule/${activeCapsule.id}` : "/app/capsules";
  const page = routeToPage(pathname);
  const pageNavbarColors = readColorMap(activeCapsule?.custom_page_navbar_colors);
  const pageNavbarColor =
    mood === "custom" ? pageNavbarColors[page] ?? activeCapsule?.custom_navbar_color : null;
  const pageNavbarTextColors = readColorMap(activeCapsule?.custom_page_navbar_text_colors);
  const pageNavbarTextColor =
    mood === "custom"
      ? pageNavbarTextColors[page] ?? activeCapsule?.custom_navbar_text_color ?? null
      : null;
  const navStyle = pageNavbarColor
    ? {
        background: `linear-gradient(135deg, ${pageNavbarColor}, ${pageNavbarColor}), ${pageNavbarColor}`,
        borderColor: "hsl(0 0% 100% / 0.18)",
        boxShadow:
          "0 14px 30px -14px hsl(0 0% 0% / 0.45), inset 0 1px 0 hsl(0 0% 100% / 0.32)",
      }
    : undefined;

  return (
    <nav
      className="sticky top-0 z-50 navbar-themed border-b pt-[env(safe-area-inset-top)]"
      style={navStyle}
      role="navigation"
      aria-label="Capsule navigation"
    >
      <div className="container mx-auto px-4 py-2">
        <div className="flex items-center justify-between gap-2 min-h-10">
          <Link to={activeCapsule ? `${capsuleBase}/home` : "/app/capsules"} className="flex items-center gap-2 group min-w-0">
          <motion.div whileHover={{ scale: 1.2, rotate: 10 }} transition={{ type: "spring", stiffness: 400 }}>
            <Heart className="w-5 h-5 text-primary fill-primary" style={{ filter: "drop-shadow(0 0 6px hsl(var(--primary) / 0.5))" }} />
          </motion.div>
            <span className="font-display text-base sm:text-lg font-semibold text-foreground truncate hidden sm:inline" style={pageNavbarTextColor ? { color: pageNavbarTextColor } : undefined}>
            Our Time Capsule
          </span>
            <span className="font-script text-base text-primary sm:hidden" style={pageNavbarTextColor ? { color: pageNavbarTextColor } : undefined}>OTC</span>
        </Link>
          <div className="flex items-center gap-2 shrink-0">
            <ProfileChip compact />
            <MoodSelector textColor={pageNavbarTextColor} />
            <SettingsPill pathname={pathname} navbarTextColor={pageNavbarTextColor} />
          </div>
        </div>

        <div className="mt-1.5 -mx-1 overflow-x-auto nav-scrollbar">
          <div className="flex w-max min-w-full items-center gap-1 px-1 pb-1">
            {links.map(({ route, label, icon: Icon }) => (
              <NavItem
                key={route}
                to={`${capsuleBase}/${route}`}
                route={route}
                label={label}
                Icon={Icon}
                pathname={pathname}
                navbarTextColor={pageNavbarTextColor}
              />
            ))}
            {activeCapsule && (
              <div className="ml-1 flex items-center gap-1 rounded-full border border-border/60 bg-background/35 px-3 py-2 shrink-0">
                <span className="text-xs font-semibold text-foreground truncate max-w-[140px]" style={pageNavbarTextColor ? { color: pageNavbarTextColor } : undefined}>
                  {activeCapsule.name}
                </span>
                <span
                  className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-primary"
                  style={pageNavbarTextColor ? { color: pageNavbarTextColor } : undefined}
                >
                  {activeCapsule.type}
                </span>
              </div>
            )}
            <Link
              to="/app/capsules"
              className="hidden md:flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-foreground/6 transition-colors shrink-0"
              style={pageNavbarTextColor ? { color: pageNavbarTextColor } : undefined}
            >
              <Layers3 className="w-4 h-4" />
              My Capsules
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function SettingsPill({ pathname, navbarTextColor }: { pathname: string; navbarTextColor: string | null }) {
  const isActive = pathname.endsWith("/settings");

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={pathname.includes("/capsule/") ? pathname.replace(/\/(home|timeline|gallery|add|edit\/[^/]+|customize|settings)$/, "/settings") : "/app/settings"}
          className={cn(
            "group relative flex items-center overflow-hidden rounded-full transition-all duration-300",
            isActive
              ? "w-[124px] bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_hsl(var(--primary)/0.9)] ring-1 ring-primary/35"
              : "w-10 text-muted-foreground hover:w-[124px] hover:text-foreground hover:bg-foreground/6"
          )}
          style={!isActive && navbarTextColor ? { color: navbarTextColor } : undefined}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <span
            className={cn(
              "whitespace-nowrap pr-4 text-sm font-medium transition-all duration-300",
              isActive ? "opacity-100 translate-x-0" : "opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
            )}
          >
            Settings
          </span>
        </Link>
      </TooltipTrigger>
      {!isActive && <TooltipContent>Settings</TooltipContent>}
    </Tooltip>
  );
}

function NavItem({
  to,
  route,
  label,
  Icon,
  pathname,
  navbarTextColor,
}: {
  to: string;
  route: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  pathname: string;
  navbarTextColor: string | null;
}) {
  const isActive =
    route === "home"
      ? pathname.endsWith("/home")
      : pathname.includes(`/${route}`);

  return (
    <Link
      to={to}
      className={cn(
        "relative flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all duration-300 min-h-10 shrink-0",
        isActive
          ? "bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_hsl(var(--primary)/0.9)] ring-1 ring-primary/35"
          : "text-muted-foreground hover:text-foreground hover:bg-foreground/6"
      )}
      style={!isActive && navbarTextColor ? { color: navbarTextColor } : undefined}
    >
      <Icon className="w-4 h-4 relative z-10" />
      <span className="hidden sm:inline relative z-10">{label}</span>
    </Link>
  );
}
