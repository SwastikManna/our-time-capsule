export type PersonLite = {
  display_name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
};

/** A warm, human label for a member profile. */
export function personName(person: PersonLite | null | undefined, fallback = "Someone") {
  const name = person?.display_name?.trim() || person?.username?.trim();
  return name || fallback;
}

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
