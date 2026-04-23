import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FolderHeart, ShieldCheck, UsersRound } from "lucide-react";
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
  capsulesJoined: number;
  capsulesOwned: number;
  friendsCount: number;
  memoriesCount: number;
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
      const capsulesJoined = capsuleIds.length;
      const capsulesOwned = (memberships ?? []).filter((row) => row.role === "owner").length;

      let friendsCount = 0;
      let memoriesCount = 0;
      if (capsuleIds.length > 0) {
        const [{ data: peerRows, error: peerError }, { count, error: eventsError }] = await Promise.all([
          supabase
            .from("capsule_members")
            .select("user_id")
            .in("capsule_id", capsuleIds)
            .neq("user_id", userId),
          supabase
            .from("events")
            .select("id", { count: "exact", head: true })
            .in("capsule_id", capsuleIds),
        ]);

        if (peerError) throw peerError;
        if (eventsError) throw eventsError;
        friendsCount = new Set((peerRows ?? []).map((row) => row.user_id)).size;
        memoriesCount = count ?? 0;
      }

      return {
        id: profileRow.id,
        displayName:
          profileRow.display_name?.trim() || profileRow.username?.trim() || profileRow.email.split("@")[0],
        username: profileRow.username,
        bio: profileRow.bio,
        avatarUrl: profileRow.avatar_url,
        capsulesJoined,
        capsulesOwned,
        friendsCount,
        memoriesCount,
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
      capsulesJoined: 0,
      capsulesOwned: 0,
      friendsCount: 0,
      memoriesCount: 0,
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
                    {profile.bio?.trim() || "No bio added yet."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <MetricCard icon={<UsersRound className="w-4 h-4 text-primary" />} label="Friends" value={`${profile.friendsCount}`} />
                <MetricCard icon={<FolderHeart className="w-4 h-4 text-primary" />} label="Capsules Joined" value={`${profile.capsulesJoined}`} />
                <MetricCard icon={<ShieldCheck className="w-4 h-4 text-primary" />} label="Capsules Owned" value={`${profile.capsulesOwned}`} />
                <MetricCard icon={<BookOpen className="w-4 h-4 text-primary" />} label="Memories in Capsules" value={`${profile.memoriesCount}`} />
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
      <div className="flex items-center gap-2">
        {icon}
        <p className="text-xs account-muted uppercase tracking-[0.12em]">{label}</p>
      </div>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

