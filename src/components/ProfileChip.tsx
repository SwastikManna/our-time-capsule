import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import "./ProfileChip.css";

type ProfileLike = {
  avatar_url?: string | null;
  display_name?: string | null;
  full_name?: string | null;
  email?: string | null;
};

/**
 * The signed-in person's picture and name. Clicking it opens their profile page.
 * It shows their own saved avatar first, then the photo from their Google account, then their initial.
 */
export default function ProfileChip({ compact = false }: { compact?: boolean }) {
  const { session, user, profile } = useAuth();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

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
  const showImage = !!avatar && avatar !== failedUrl;

  return (
    <NavLink
      to="/app/profile"
      className={({ isActive }) =>
        `otc-chip${compact ? " otc-chip-compact" : ""}${isActive ? " is-active" : ""}`
      }
      aria-label={`Open ${name}'s profile`}
      title="My profile"
    >
      <span className="otc-chip-avatar">
        {showImage ? (
          <img src={avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(avatar)} />
        ) : (
          <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        )}
      </span>
      {!compact && <span className="otc-chip-name">{name}</span>}
    </NavLink>
  );
}
