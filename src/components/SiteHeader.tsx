import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Heart } from "lucide-react";
import { AnimatedHourglass } from "@/components/LandingArt";
import ProfileChip from "@/components/ProfileChip";
import CapsulesMenu from "@/components/CapsulesMenu";
import "@/pages/PublicLandingPage.css";
import "./SiteHeader.css";

export type SiteLink = { to: string; label: string; menu?: boolean };

/** The four account areas. The landing page and the account pages share this list and this header. */
export const ACCOUNT_LINKS: SiteLink[] = [
  { to: "/app/profile", label: "My Profile" },
  { to: "/app/capsules", label: "My Capsules", menu: true },
  { to: "/app/activity", label: "Activity" },
  { to: "/app/settings", label: "Settings" },
];

export default function SiteHeader({
  links,
  sticky = false,
  trailing,
}: {
  links: SiteLink[];
  sticky?: boolean;
  trailing?: ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!sticky) return;
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sticky]);

  return (
    <header className={`lp-header lp-scale${sticky ? " lp-header-sticky" : ""}${scrolled ? " is-scrolled" : ""}`}>
      <Link to="/" className="lp-logo">
        <span className="lp-logo-icon">
          <AnimatedHourglass />
        </span>
        <span>Our Time Capsule</span>
      </Link>
      <span className="lp-rule" aria-hidden="true" />
      <nav className="lp-nav" aria-label="Main">
        <Heart className="lp-nav-heart" strokeWidth={1.5} aria-hidden="true" />
        {links.map((link) =>
          link.menu ? (
            <CapsulesMenu key={link.label} variant="site" />
          ) : (
          <NavLink key={link.label} to={link.to} className={({ isActive }) => (isActive ? "is-active" : undefined)}>
            {link.label}
          </NavLink>
          )
        )}
        <ProfileChip />
        {trailing}
      </nav>
    </header>
  );
}
