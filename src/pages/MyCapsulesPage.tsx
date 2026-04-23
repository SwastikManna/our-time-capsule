import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { FolderHeart, Images, ShieldCheck, UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";

type CapsuleFilter = "all" | "owned" | "shared" | "recent";

type MemberPreview = {
  user_id: string;
  capsule_id: string;
  role: string;
  user: {
    display_name: string | null;
    avatar_url: string | null;
    email: string | null;
  } | null;
};

function initialsFromMember(member: MemberPreview) {
  const base = member.user?.display_name || member.user?.email || "M";
  return base.slice(0, 2).toUpperCase();
}

export default function MyCapsulesPage() {
  const { memberships, setActiveCapsuleId, createCapsule, joinCapsule } = useAuth();
  const [filter, setFilter] = useState<CapsuleFilter>("all");
  const [name, setName] = useState("");
  const [type, setType] = useState<"couple" | "group">("couple");
  const [inviteCode, setInviteCode] = useState("");
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [loadingJoin, setLoadingJoin] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<{
    id: string;
    name: string | null;
    avatarUrl: string | null;
  } | null>(null);

  const capsuleIds = useMemo(
    () => memberships.map((membership) => membership.capsule_id),
    [memberships]
  );

  const { data: memberRows } = useQuery({
    queryKey: ["capsules-member-rows", capsuleIds.join(",")],
    enabled: capsuleIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select("capsule_id, role, user_id, user:profiles(display_name, avatar_url, email)")
        .in("capsule_id", capsuleIds);
      if (error) throw error;
      return (data ?? []) as MemberPreview[];
    },
  });

  const { data: eventRows } = useQuery({
    queryKey: ["capsules-memory-counts", capsuleIds.join(",")],
    enabled: capsuleIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("capsule_id, updated_at")
        .in("capsule_id", capsuleIds);
      if (error) throw error;
      return data ?? [];
    },
  });

  const membersByCapsule = useMemo(() => {
    const map = new Map<string, MemberPreview[]>();
    for (const row of memberRows ?? []) {
      const list = map.get(row.capsule_id) ?? [];
      list.push(row);
      map.set(row.capsule_id, list);
    }
    return map;
  }, [memberRows]);

  const memberCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const [capsuleId, rows] of membersByCapsule.entries()) {
      map.set(capsuleId, rows.length);
    }
    return map;
  }, [membersByCapsule]);

  const eventCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of eventRows ?? []) {
      map.set(row.capsule_id, (map.get(row.capsule_id) ?? 0) + 1);
    }
    return map;
  }, [eventRows]);

  const lastActivityMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of eventRows ?? []) {
      const current = map.get(row.capsule_id);
      if (!current || new Date(row.updated_at) > new Date(current)) {
        map.set(row.capsule_id, row.updated_at);
      }
    }
    return map;
  }, [eventRows]);

  const filteredMemberships = useMemo(() => {
    switch (filter) {
      case "owned":
        return memberships.filter((membership) => membership.role === "owner");
      case "shared":
        return memberships.filter((membership) => membership.role !== "owner");
      case "recent":
        return [...memberships].sort((a, b) => {
          const aActivity = lastActivityMap.get(a.capsule_id) ?? a.capsule.updated_at;
          const bActivity = lastActivityMap.get(b.capsule_id) ?? b.capsule.updated_at;
          return new Date(bActivity).getTime() - new Date(aActivity).getTime();
        });
      default:
        return memberships;
    }
  }, [filter, memberships, lastActivityMap]);

  const onCreate = async () => {
    setLoadingCreate(true);
    try {
      const capsule = await createCapsule({ name, type });
      setActiveCapsuleId(capsule.id);
      toast.success("Capsule created");
      setName("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create capsule");
    } finally {
      setLoadingCreate(false);
    }
  };

  const onJoin = async () => {
    setLoadingJoin(true);
    try {
      const capsuleId = await joinCapsule(inviteCode);
      setActiveCapsuleId(capsuleId);
      toast.success("Joined capsule");
      setInviteCode("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join capsule");
    } finally {
      setLoadingJoin(false);
    }
  };

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-6xl space-y-8">
        <section className="account-card rounded-3xl p-6">
          <h1 className="font-display text-4xl">My Capsules</h1>
          <p className="account-muted mt-2">
            View every capsule you belong to, switch quickly, and keep each memory-space organized.
          </p>
          <div className="mt-4 flex gap-2">
            <Link to="/app/capsules/new">
              <Button className="account-primary-btn rounded-full">Open Create Screen</Button>
            </Link>
            <Link to="/app/capsules/join">
              <Button className="account-outline-btn rounded-full">
                Open Join Screen
              </Button>
            </Link>
          </div>
        </section>

        <section className="grid lg:grid-cols-2 gap-4">
          <article className="account-card rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-2xl">Create Capsule</h2>
            <div className="space-y-2">
              <Label>Capsule Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Our Forever Capsule"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={type === "couple" ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setType("couple")}
              >
                Couple
              </Button>
              <Button
                type="button"
                variant={type === "group" ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setType("group")}
              >
                Group
              </Button>
            </div>
            <Button className="account-primary-btn rounded-full" onClick={() => void onCreate()} disabled={loadingCreate}>
              {loadingCreate ? "Creating..." : "Create Capsule"}
            </Button>
          </article>

          <article className="account-card rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-2xl">Join Capsule</h2>
            <div className="space-y-2">
              <Label>Invite Code</Label>
              <Input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="AB12CD34"
              />
            </div>
            <Button className="account-outline-btn rounded-full" onClick={() => void onJoin()} disabled={loadingJoin}>
              {loadingJoin ? "Joining..." : "Join with Code"}
            </Button>
          </article>
        </section>

        <section className="space-y-4">
          <Tabs value={filter} onValueChange={(value) => setFilter(value as CapsuleFilter)}>
            <TabsList className="grid grid-cols-4 max-w-xl">
              <TabsTrigger value="all">All Capsules</TabsTrigger>
              <TabsTrigger value="owned">Owned by Me</TabsTrigger>
              <TabsTrigger value="shared">Shared With Me</TabsTrigger>
              <TabsTrigger value="recent">Recently Active</TabsTrigger>
            </TabsList>
          </Tabs>

          {filteredMemberships.length === 0 ? (
            <article className="account-card rounded-3xl border-dashed p-10 text-center">
              <h3 className="font-display text-3xl">No capsules yet</h3>
              <p className="account-muted mt-2">
                Create your first capsule or join one with an invite code.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Link to="/app/capsules/new">
                  <Button className="account-primary-btn rounded-full">Create Capsule</Button>
                </Link>
                <Link to="/app/capsules/join">
                  <Button className="account-outline-btn rounded-full">
                    Join Capsule
                  </Button>
                </Link>
              </div>
            </article>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMemberships.map((membership) => {
                const memberCount = memberCountMap.get(membership.capsule_id) ?? 1;
                const memoryCount = eventCountMap.get(membership.capsule_id) ?? 0;
                const lastActivity =
                  lastActivityMap.get(membership.capsule_id) ?? membership.capsule.updated_at;
                const cover = membership.capsule.hero_image_url;
                const members = membersByCapsule.get(membership.capsule_id) ?? [];
                const owner = members.find((member) => member.role === "owner");
                const previewMembers = members.slice(0, 4);

                return (
                  <article
                    key={membership.id}
                    className="account-card rounded-2xl overflow-hidden"
                  >
                    <div
                      className="h-24 bg-muted/40"
                      style={
                        cover
                          ? {
                              backgroundImage: `linear-gradient(to bottom, hsl(var(--background) / 0.2), hsl(var(--background) / 0.72)), url(${cover})`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }
                          : {
                              backgroundImage:
                                "linear-gradient(135deg, hsl(352 32% 22%), hsl(344 30% 18%))",
                            }
                      }
                    />
                    <div className="p-4">
                      <p className="font-display text-2xl">{membership.capsule.name}</p>
                      <p className="text-xs account-muted mt-1 capitalize">
                        {membership.capsule.type} capsule - role: {membership.role}
                      </p>
                      <div className="text-xs account-muted mt-1">
                        Owner:{" "}
                        {owner?.user_id ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedProfile({
                                id: owner.user_id,
                                name: owner.user?.display_name || owner.user?.email || "Unknown",
                                avatarUrl: owner.user?.avatar_url ?? null,
                              });
                            }}
                            className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                          >
                            {owner?.user?.display_name || owner?.user?.email || "Unknown"}
                          </button>
                        ) : (
                          "Unknown"
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        {previewMembers.map((member) => (
                          <button
                            key={member.user_id}
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedProfile({
                                id: member.user_id,
                                name: member.user?.display_name || member.user?.email || "Member",
                                avatarUrl: member.user?.avatar_url ?? null,
                              });
                            }}
                            className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            aria-label={`Open ${member.user?.display_name || "member"} public profile`}
                          >
                            <Avatar className="h-8 w-8 border border-border/70 hover:brightness-110 transition">
                              <AvatarImage src={member.user?.avatar_url || ""} alt={member.user?.display_name || "Member"} />
                              <AvatarFallback className="text-[10px]">{initialsFromMember(member)}</AvatarFallback>
                            </Avatar>
                          </button>
                        ))}
                        {memberCount > previewMembers.length && (
                          <span className="text-xs account-muted">
                            +{memberCount - previewMembers.length} more
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-3">
                        <div className="account-soft-card rounded-xl p-2 text-center">
                          <UsersRound className="w-3.5 h-3.5 mx-auto text-primary" />
                          <p className="text-xs mt-1">{memberCount}</p>
                        </div>
                        <div className="account-soft-card rounded-xl p-2 text-center">
                          <Images className="w-3.5 h-3.5 mx-auto text-primary" />
                          <p className="text-xs mt-1">{memoryCount}</p>
                        </div>
                        <div className="account-soft-card rounded-xl p-2 text-center">
                          <ShieldCheck className="w-3.5 h-3.5 mx-auto text-primary" />
                          <p className="text-[10px] mt-1 uppercase">{membership.role}</p>
                        </div>
                      </div>

                      <p className="text-xs account-muted mt-3">
                        Last activity: {new Date(lastActivity).toLocaleString()}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <Button className="account-outline-btn rounded-full" onClick={() => setActiveCapsuleId(membership.capsule_id)}>
                          Switch
                        </Button>
                        <Link to={`/capsule/${membership.capsule_id}/home`}>
                          <Button className="account-primary-btn rounded-full">
                            <FolderHeart className="w-4 h-4 mr-1" />
                            Enter Capsule
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <PublicProfileDialog
        userId={selectedProfile?.id ?? null}
        open={!!selectedProfile}
        onOpenChange={(open) => !open && setSelectedProfile(null)}
        initialName={selectedProfile?.name}
        initialAvatarUrl={selectedProfile?.avatarUrl}
      />
    </div>
  );
}
