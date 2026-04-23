import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Sparkles, Star, TrendingUp, UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AvatarLightbox from "@/components/profile/AvatarLightbox";

type PublicProfileDialogProps = {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string | null;
  initialAvatarUrl?: string | null;
};

type PublicProfileData = {
  id: string;
  displayName: string;
  username: string | null;
  bio: string | null;
  avatarUrl: string | null;
  trustScore: number;
  level: number;
  xp: number;
  reviewAverage: number;
  reviewCount: number;
  acceptedCount: number;
  completedCount: number;
  teachSkills: string[];
  learnSkills: string[];
};

function getInitials(value: string) {
  return value
    .split(" ")
    .map((part) => part.trim()[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function PublicProfileDialog({
  userId,
  open,
  onOpenChange,
  initialName,
  initialAvatarUrl,
}: PublicProfileDialogProps) {
  const [avatarExpanded, setAvatarExpanded] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["public-profile-dialog", userId],
    enabled: open && !!userId,
    queryFn: async (): Promise<PublicProfileData> => {
      if (!userId) throw new Error("Missing user id");

      const { data: profileRow, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, username, bio, avatar_url, email")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      const { data: memberships, error: memberError } = await supabase
        .from("capsule_members")
        .select("capsule_id, role")
        .eq("user_id", userId);

      if (memberError) throw memberError;

      const capsuleIds = [...new Set((memberships ?? []).map((row) => row.capsule_id))];
      const ownedCount = (memberships ?? []).filter((row) => row.role === "owner").length;
      const acceptedCount = memberships?.length ?? 0;

      let completedCount = 0;
      if (capsuleIds.length > 0) {
        const { data: eventsData, error: eventsError } = await supabase
          .from("events")
          .select("capsule_id")
          .in("capsule_id", capsuleIds);

        if (eventsError) throw eventsError;
        completedCount = new Set((eventsData ?? []).map((row) => row.capsule_id)).size;
      }

      const xp = acceptedCount * 40 + ownedCount * 30 + completedCount * 18;
      const level = Math.max(1, Math.floor(xp / 120) + 1);
      const trustScore = Math.min(100, Math.round(35 + acceptedCount * 6 + ownedCount * 12 + completedCount * 4));

      const defaultTeach = ownedCount > 0 ? ["Capsule Hosting", "Story Keeping"] : ["Memory Notes"];
      const defaultLearn = ["Photo Curation", "Timeline Craft"];

      return {
        id: profileRow.id,
        displayName:
          profileRow.display_name?.trim() || profileRow.username?.trim() || profileRow.email.split("@")[0],
        username: profileRow.username,
        bio: profileRow.bio,
        avatarUrl: profileRow.avatar_url,
        trustScore,
        level,
        xp,
        reviewAverage: 0,
        reviewCount: 0,
        acceptedCount,
        completedCount,
        teachSkills: defaultTeach,
        learnSkills: defaultLearn,
      };
    },
  });

  const profile = useMemo(() => {
    if (data) return data;
    return {
      id: userId ?? "fallback",
      displayName: initialName || "Member",
      username: null,
      bio: null,
      avatarUrl: initialAvatarUrl || null,
      trustScore: 0,
      level: 1,
      xp: 0,
      reviewAverage: 0,
      reviewCount: 0,
      acceptedCount: 0,
      completedCount: 0,
      teachSkills: [],
      learnSkills: [],
    } satisfies PublicProfileData;
  }, [data, initialAvatarUrl, initialName, userId]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="account-card border-border/60 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">Public Profile</DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-3">
              <div className="h-20 rounded-2xl bg-background/35 animate-pulse" />
              <div className="h-24 rounded-2xl bg-background/35 animate-pulse" />
              <div className="h-16 rounded-2xl bg-background/35 animate-pulse" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="account-soft-card rounded-2xl p-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAvatarExpanded(true)}
                  className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label={`Open ${profile.displayName} profile photo`}
                >
                  <Avatar className="h-14 w-14 border border-border/70">
                    <AvatarImage src={profile.avatarUrl || ""} alt={profile.displayName} />
                    <AvatarFallback>{getInitials(profile.displayName)}</AvatarFallback>
                  </Avatar>
                </button>
                <div className="min-w-0">
                  <p className="font-display text-2xl leading-tight truncate">{profile.displayName}</p>
                  {profile.username ? (
                    <p className="text-xs account-muted truncate">@{profile.username}</p>
                  ) : null}
                  <p className="text-sm account-muted mt-1">
                    {profile.bio?.trim() || "This member keeps memories with care."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <MetricCard icon={<BadgeCheck className="w-4 h-4 text-primary" />} label="Trust Score" value={`${profile.trustScore}/100`} />
                <MetricCard icon={<TrendingUp className="w-4 h-4 text-primary" />} label="Level / XP" value={`Lv ${profile.level} · ${profile.xp} XP`} />
                <MetricCard icon={<Star className="w-4 h-4 text-primary" />} label="Reviews" value={profile.reviewCount > 0 ? `${profile.reviewAverage.toFixed(1)} (${profile.reviewCount})` : "No reviews yet"} />
                <MetricCard icon={<UsersRound className="w-4 h-4 text-primary" />} label="Activity" value={`${profile.acceptedCount} accepted · ${profile.completedCount} completed`} />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <ChipPanel title="Teaches">
                  {profile.teachSkills.length ? profile.teachSkills.map((item) => <SkillChip key={item} label={item} />) : <span className="text-xs account-muted">No skills yet</span>}
                </ChipPanel>
                <ChipPanel title="Learns">
                  {profile.learnSkills.length ? profile.learnSkills.map((item) => <SkillChip key={item} label={item} />) : <span className="text-xs account-muted">No skills yet</span>}
                </ChipPanel>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AvatarLightbox
        open={avatarExpanded}
        onOpenChange={setAvatarExpanded}
        imageUrl={profile.avatarUrl}
        title={`${profile.displayName} · Avatar`}
      />
    </>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="account-soft-card rounded-xl p-3">
      <div className="flex items-center gap-2">{icon}<p className="text-xs account-muted uppercase tracking-[0.12em]">{label}</p></div>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function ChipPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="account-soft-card rounded-xl p-3">
      <p className="text-xs account-muted uppercase tracking-[0.12em]">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function SkillChip({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-border/70 bg-background/30 px-2.5 py-1 text-xs inline-flex items-center gap-1">
      <Sparkles className="w-3 h-3 text-primary" />
      {label}
    </span>
  );
}
