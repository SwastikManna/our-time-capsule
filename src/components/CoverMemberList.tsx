import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Heart, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import "./CoverMemberList.css";

type MemberRow = {
  id: string;
  role: string;
  user_id: string;
  joined_at: string | null;
  profile: {
    id: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
};

function roleRank(role: string) {
  if (role === "owner") return 0;
  if (role === "admin") return 1;
  return 2;
}

function roleLabel(role: string) {
  if (role === "owner") return "Owner";
  if (role === "admin") return "Admin";
  return "Member";
}

function MemberAvatar({
  name,
  url,
  className = "",
}: {
  name: string;
  url?: string | null;
  className?: string;
}) {
  return (
    <Avatar className={`otc-cm-avatar ${className}`}>
      <AvatarImage src={url || ""} alt={name} />
      <AvatarFallback className="otc-cm-fallback">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

function joinedLabel(joinedAt: string | null) {
  if (!joinedAt) return null;
  const date = new Date(joinedAt);
  return Number.isNaN(date.getTime()) ? null : format(date, "MMM yyyy");
}

/** Member list floating in the cover's empty right-hand sky. Couples get a romantic
 *  pair layout; groups get a crew list with role badges. */
export default function CoverMemberList() {
  const { activeCapsule, user } = useAuth();
  const isGroup = activeCapsule?.type === "group";

  const { data: members } = useQuery({
    queryKey: ["capsule-cover-members", activeCapsule?.id],
    enabled: !!activeCapsule?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select("id, role, user_id, joined_at, profile:profiles(id, display_name, avatar_url)")
        .eq("capsule_id", activeCapsule!.id)
        .order("joined_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as MemberRow[];
    },
  });

  if (!activeCapsule || !members?.length) return null;

  const sorted = [...members].sort((a, b) => {
    const byRole = roleRank(a.role) - roleRank(b.role);
    if (byRole !== 0) return byRole;
    return (a.joined_at ?? "").localeCompare(b.joined_at ?? "");
  });
  const nameOf = (member: MemberRow) => member.profile?.display_name?.trim() || "Member";

  if (!isGroup) {
    const [first, second] = sorted;
    return (
      <motion.aside
        className="otc-cover-members"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.9, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Capsule members"
      >
        <div className="otc-cm-pair">
          <MemberAvatar name={nameOf(first)} url={first.profile?.avatar_url} className="otc-cm-avatar-lg" />
          {second ? (
            <MemberAvatar name={nameOf(second)} url={second.profile?.avatar_url} className="otc-cm-avatar-lg otc-cm-pair-second" />
          ) : (
            <span className="otc-cm-avatar otc-cm-avatar-lg otc-cm-avatar-waiting otc-cm-pair-second" aria-hidden="true">
              <Heart className="h-4 w-4" />
            </span>
          )}
          <span className="otc-cm-heart-badge" aria-hidden="true">
            <Heart className="h-3 w-3" fill="currentColor" />
          </span>
        </div>
        <p className="otc-cm-couple-title">Just the two of us</p>
        <ul className="otc-cm-list">
          {sorted.map((member) => {
            const joined = joinedLabel(member.joined_at);
            return (
              <li key={member.id} className="otc-cm-row">
                <div className="otc-cm-texts">
                  <span className="otc-cm-name">
                    {nameOf(member)}
                    {user?.id === member.user_id ? " (You)" : ""}
                  </span>
                  {joined && <span className="otc-cm-sub">Joined {joined}</span>}
                </div>
              </li>
            );
          })}
          {!second && (
            <li className="otc-cm-row">
              <div className="otc-cm-texts">
                <span className="otc-cm-name otc-cm-waiting">Waiting for your partner</span>
                <span className="otc-cm-sub">Invite them to join this capsule</span>
              </div>
            </li>
          )}
        </ul>
      </motion.aside>
    );
  }

  return (
    <motion.aside
      className="otc-cover-members"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.9, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Capsule members"
    >
      <div className="otc-cm-head-row">
        <Users className="otc-cm-head-icon" aria-hidden="true" />
        <p className="otc-cm-group-title">The whole crew</p>
        <span className="otc-cm-count">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>
      <ul className="otc-cm-list otc-cm-list-scroll">
        {sorted.map((member) => (
          <li key={member.id} className="otc-cm-row">
            <MemberAvatar name={nameOf(member)} url={member.profile?.avatar_url} />
            <span className="otc-cm-name">
              {nameOf(member)}
              {user?.id === member.user_id ? " (You)" : ""}
            </span>
            <span className={`otc-cm-role otc-cm-role-${member.role}`}>{roleLabel(member.role)}</span>
          </li>
        ))}
      </ul>
    </motion.aside>
  );
}
