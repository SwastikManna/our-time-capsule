import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Crown, Heart, Sparkles, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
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

function StarDivider() {
  return (
    <div className="otc-cm-divider" aria-hidden="true">
      <span className="otc-cm-divider-star">✦</span>
    </div>
  );
}

/** Member list floating centred on the cover's right edge, collapsed behind a
 *  small arrow tab. Couples get a romantic pair layout; groups a crew list.
 *  Clicking a member opens their profile. The panel has no close button —
 *  the arrow inside its body pulls it back in. */
export default function CoverMemberList() {
  const { activeCapsule, user } = useAuth();
  const isGroup = activeCapsule?.type === "group";
  const [expanded, setExpanded] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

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
  const selectedMember = sorted.find((member) => member.user_id === selectedMemberId) ?? null;

  const profileDialog = (
    <PublicProfileDialog
      userId={selectedMemberId}
      open={!!selectedMemberId}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setSelectedMemberId(null);
      }}
      initialName={selectedMember ? nameOf(selectedMember) : null}
      initialAvatarUrl={selectedMember?.profile?.avatar_url ?? null}
    />
  );

  const collapseArrow = (
    <button
      type="button"
      className="otc-cm-pullin"
      onClick={() => setExpanded(false)}
      aria-label="Collapse members list"
      title="Pull in"
    >
      <ChevronRight className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  const header = (
    <div className="otc-cm-head">
      <span className="otc-cm-head-icon-wrap" aria-hidden="true">
        <Users className="otc-cm-head-icon" />
      </span>
      <p className="otc-cm-title">The Inner Circle</p>
      <span className="otc-cm-count">
        {members.length} {members.length === 1 ? "member" : "members"}
      </span>
      {collapseArrow}
    </div>
  );

  if (!isGroup) {
    const [first, second] = sorted;
    return (
      <>
        <div className="otc-cover-members-wrap">
          {expanded && (
            <motion.aside
              className="otc-cover-members"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Capsule members"
            >
              <div className="otc-cm-flourish otc-cm-flourish-tl" aria-hidden="true" />
              <div className="otc-cm-flourish otc-cm-flourish-br" aria-hidden="true" />
              {header}
              <StarDivider />
              <div className="otc-cm-pair">
                <button
                  type="button"
                  className="otc-cm-pair-btn"
                  onClick={() => setSelectedMemberId(first.user_id)}
                  aria-label={`View ${nameOf(first)}'s profile`}
                >
                  <MemberAvatar name={nameOf(first)} url={first.profile?.avatar_url} className="otc-cm-avatar-lg" />
                </button>
                {second ? (
                  <button
                    type="button"
                    className="otc-cm-pair-btn otc-cm-pair-second"
                    onClick={() => setSelectedMemberId(second.user_id)}
                    aria-label={`View ${nameOf(second)}'s profile`}
                  >
                    <MemberAvatar name={nameOf(second)} url={second.profile?.avatar_url} className="otc-cm-avatar-lg" />
                  </button>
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
                    <li key={member.id}>
                      <button
                        type="button"
                        className="otc-cm-row otc-cm-row-btn"
                        onClick={() => setSelectedMemberId(member.user_id)}
                        aria-label={`View ${nameOf(member)}'s profile`}
                      >
                        <span className="otc-cm-texts">
                          <span className="otc-cm-name">
                            {nameOf(member)}
                            {user?.id === member.user_id ? " (You)" : ""}
                          </span>
                          <span className="otc-cm-sub">
                            {joined ? `Joined ${joined}` : "Together in this capsule"}
                            <Heart className="otc-cm-sub-heart" fill="currentColor" aria-hidden="true" />
                          </span>
                        </span>
                      </button>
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
              <StarDivider />
              <p className="otc-cm-tagline">Two hearts, one little world</p>
            </motion.aside>
          )}
          <button
            type="button"
            className="otc-cm-toggle"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse members list" : "Show members list"}
            title={expanded ? "Collapse members list" : "Show members list"}
          >
            {expanded ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
        </div>
        {profileDialog}
      </>
    );
  }

  return (
    <>
      <div className="otc-cover-members-wrap">
        {expanded && (
          <motion.aside
            className="otc-cover-members"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Capsule members"
          >
            <div className="otc-cm-flourish otc-cm-flourish-tl" aria-hidden="true" />
            <div className="otc-cm-flourish otc-cm-flourish-br" aria-hidden="true" />
            {header}
            <StarDivider />
            <ul className="otc-cm-list otc-cm-list-scroll">
              {sorted.map((member) => (
                <li key={member.id}>
                  <button
                    type="button"
                    className="otc-cm-row otc-cm-row-btn"
                    onClick={() => setSelectedMemberId(member.user_id)}
                    aria-label={`View ${nameOf(member)}'s profile`}
                  >
                    <MemberAvatar name={nameOf(member)} url={member.profile?.avatar_url} />
                    <span className="otc-cm-texts">
                      <span className="otc-cm-name">
                        {nameOf(member)}
                        {user?.id === member.user_id ? " (You)" : ""}
                      </span>
                      <span className="otc-cm-sub">
                        {member.role === "owner" ? "Our capsule" : "Crew member"}
                      </span>
                    </span>
                    <span className={`otc-cm-role otc-cm-role-${member.role}`}>
                      {member.role === "owner" && <Crown className="h-3 w-3" aria-hidden="true" />}
                      {roleLabel(member.role)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <StarDivider />
            <p className="otc-cm-tagline">
              A little world shared together
              <Sparkles className="otc-cm-tagline-icon" aria-hidden="true" />
            </p>
          </motion.aside>
        )}
        <button
          type="button"
          className="otc-cm-toggle"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse members list" : "Show members list"}
          title={expanded ? "Collapse members list" : "Show members list"}
        >
          {expanded ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>
      {profileDialog}
    </>
  );
}
