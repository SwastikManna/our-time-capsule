import type { PersonLite } from "@/lib/people";
import { initialsOf, personName } from "@/lib/people";
import "./MemberAvatar.css";

/** A small round member photo, or their initials in a warm tinted circle. */
export default function MemberAvatar({
  person,
  name,
  size = "sm",
  pending = false,
  className = "",
}: {
  person?: PersonLite | null;
  name?: string;
  size?: "xs" | "sm" | "md";
  /** Waiting members get a dashed, faded ring. */
  pending?: boolean;
  className?: string;
}) {
  const label = name || personName(person, "Member");
  const avatar = person?.avatar_url?.trim();
  return (
    <span
      className={`otc-avatar is-${size}${pending ? " is-pending" : ""}${className ? ` ${className}` : ""}`}
      title={pending ? `${label} — waiting for their side` : label}
      aria-hidden="true"
    >
      {avatar && !pending ? (
        <img src={avatar} alt="" draggable={false} />
      ) : (
        <span>{initialsOf(label)}</span>
      )}
    </span>
  );
}
