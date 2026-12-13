import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedHourglass } from "@/components/LandingArt";
import CapsulesMenu from "@/components/CapsulesMenu";
import MoodSelector from "@/components/MoodSelector";
import NotificationBell from "@/components/NotificationBell";
import ProfileChip from "@/components/ProfileChip";
import { useAuth } from "@/hooks/useAuth";
import { useMood } from "@/hooks/useMood";
import "@/pages/PublicLandingPage.css";
import "./SiteHeader.css";
import "./CapsuleHeader.css";

type EditablePage = "home" | "timeline" | "gallery" | "add" | "settings";

const links: { route: EditablePage; label: string }[] = [
  { route: "home", label: "Home" },
  { route: "timeline", label: "Timeline" },
  { route: "gallery", label: "Gallery" },
  { route: "add", label: "Add Memory" },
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
  const capsuleBase = activeCapsule ? `/capsule/${activeCapsule.id}` : "/app/profile";
  const page = routeToPage(pathname);
  const pageNavbarColors = readColorMap(activeCapsule?.custom_page_navbar_colors);
  const pageNavbarColor =
    mood === "custom" ? pageNavbarColors[page] ?? activeCapsule?.custom_navbar_color : null;
  const pageNavbarTextColors = readColorMap(activeCapsule?.custom_page_navbar_text_colors);
  const pageNavbarTextColor =
    mood === "custom"
      ? pageNavbarTextColors[page] ?? activeCapsule?.custom_navbar_text_color ?? null
      : null;

  // Same header as the landing and account pages. A custom theme's own navbar colours still win.
  const headerStyle = {
    ...(pageNavbarColor ? { background: pageNavbarColor } : {}),
    ...(pageNavbarTextColor ? { "--otc-nav-text": pageNavbarTextColor } : {}),
  } as CSSProperties;

  const settingsTo = pathname.includes("/capsule/")
    ? pathname.replace(/\/(home|timeline|gallery|add|edit\/[^/]+|customize|settings)$/, "/settings")
    : "/app/profile";
  const settingsActive = pathname.endsWith("/settings");

  return (
    <header
      className={cn("lp-header lp-scale lp-header-sticky otc-cap-header", pageNavbarTextColor && "otc-cap-custom-text")}
      style={headerStyle}
    >
      <Link to="/" className="lp-logo" aria-label="Our Time Capsule home">
        <span className="lp-logo-icon">
          <AnimatedHourglass />
        </span>
        <span className="otc-cap-logo-text">Our Time Capsule</span>
      </Link>
      <span className="lp-rule" aria-hidden="true" />
      <nav className="lp-nav" aria-label="Capsule navigation">
        {activeCapsule &&
          links.map(({ route, label }) => (
            <Link
              key={route}
              to={`${capsuleBase}/${route}`}
              className={page === route ? "is-active" : undefined}
              aria-current={page === route ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        <CapsulesMenu variant="site" />
      </nav>
      <div className="otc-cap-actions">
        {activeCapsule && (
          <span className="otc-cap-chip" title={activeCapsule.name}>
            <span className="otc-cap-chip-name">{activeCapsule.name}</span>
            <span className="otc-cap-chip-type">{activeCapsule.type}</span>
          </span>
        )}
        <MoodSelector textColor={pageNavbarTextColor} />
        <NotificationBell className="otc-cap-icon" />
        <Link
          to={settingsTo}
          className={cn("otc-cap-icon otc-cap-settings", settingsActive && "is-active")}
          aria-label="Capsule settings"
          title="Settings"
        >
          <Settings className="h-[1.15em] w-[1.15em]" />
        </Link>
        <ProfileChip compact />
      </div>
    </header>
  );
}
