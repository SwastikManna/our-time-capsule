import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, FolderHeart, ShieldCheck, UsersRound } from "lucide-react";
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
  friends: Array<{ id: string; name: string; username: string | null; avatarUrl: string | null }>;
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
  // Clicking a friend swaps the dialog to their profile; Back returns here.
  const [internalUserId, setInternalUserId] = useState<string | null>(null);

  useEffect(() => {
    setInternalUserId(null);
  }, [userId, open]);

  const effectiveUserId = internalUserId ?? userId;

  const { data, isLoading } = useQuery({
    queryKey: ["public-profile-dialog", effectiveUserId],
    enabled: open && !!effectiveUserId,
    queryFn: async (): Promise<PublicProfileData> => {
      const targetUserId = effectiveUserId;
      if (!targetUserId) throw new Error("Missing user id");

      const { data: profileRow, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, username, bio, avatar_url, email")
        .eq("id", targetUserId)
        .single();
      if (profileError) throw profileError;

      const { data: memberships, error: memberError } = await supabase
        .from("capsule_members")
        .select("capsule_id, role")
        .eq("user_id", targetUserId);
      if (memberError) throw memberError;

      const capsuleIds = [...new Set((memberships ?? []).map((row) => row.capsule_id))];
      const capsulesJoined = capsuleIds.length;
      const capsulesOwned = (memberships ?? []).filter((row) => row.role === "owner").length;

      let friendsCount = 0;
      let friends: PublicProfileData["friends"] = [];
      let memoriesCount = 0;
      if (capsuleIds.length > 0) {
        const [{ data: peerRows, error: peerError }, { count, error: eventsError }] = await Promise.all([
          supabase
            .from("capsule_members")
            .select("user_id, profile:profiles(id, display_name, username, avatar_url)")
            .in("capsule_id", capsuleIds)
            .neq("user_id", targetUserId),
          supabase
            .from("events")
            .select("id", { count: "exact", head: true })
            .in("capsule_id", capsuleIds),
        ]);

        if (peerError) throw peerError;
        if (eventsError) throw eventsError;
        const friendById = new Map<string, PublicProfileData["friends"][number]>();
        for (const row of peerRows ?? []) {
          const peer = row as unknown as {
            user_id: string;
            profile: { display_name: string | null; username: string | null; avatar_url: string | null } | null;
          };
          if (!peer.user_id || friendById.has(peer.user_id)) continue;
          friendById.set(peer.user_id, {
            id: peer.user_id,
            name: peer.profile?.display_name?.trim() || peer.profile?.username?.trim() || "Member",
            username: peer.profile?.username ?? null,
            avatarUrl: peer.profile?.avatar_url ?? null,
          });
        }
        friends = [...friendById.values()];
        friendsCount = friends.length;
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
        friends,
        memoriesCount,
      };
    },
  });

  const profile = useMemo(() => {
    if (data) return data;
    return {
      id: effectiveUserId ?? "fallback",
      displayName: initialName || "Member",
      username: null,
      bio: null,
      avatarUrl: initialAvatarUrl || null,
      capsulesJoined: 0,
      capsulesOwned: 0,
      friendsCount: 0,
      friends: [],
      memoriesCount: 0,
    } satisfies PublicProfileData;
  }, [data, initialAvatarUrl, initialName, userId]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="account-card max-h-[85vh] overflow-y-auto border-border/60 sm:max-w-xl">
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
              {internalUserId && (
                <button
                  type="button"
                  onClick={() => setInternalUserId(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to profile
                </button>
              )}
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

              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] account-muted">
                  <UsersRound className="h-4 w-4 text-primary" />
                  Friends ({profile.friends.length})
                </p>
                {profile.friends.length > 0 ? (
                  <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                    {profile.friends.map((friend) => (
                      <li key={friend.id}>
                        <button
                          type="button"
                          onClick={() => setInternalUserId(friend.id)}
                          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-background/40"
                        >
                          <Avatar className="h-9 w-9 border border-border/60">
                            <AvatarImage src={friend.avatarUrl || ""} alt={friend.name} />
                            <AvatarFallback>{getInitials(friend.name)}</AvatarFallback>
                          </Avatar>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{friend.name}</span>
                            {friend.username && (
                              <span className="block truncate text-xs account-muted">@{friend.username}</span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm account-muted">
                    No friends yet — they appear here when you share a capsule.
                  </p>
                )}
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

