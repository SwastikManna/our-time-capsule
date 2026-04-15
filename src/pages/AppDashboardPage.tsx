import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Clock3, FolderHeart, PenSquare, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export default function AppDashboardPage() {
  const { memberships, activeCapsule, setActiveCapsuleId, user } = useAuth();

  const capsuleIds = useMemo(() => memberships.map((m) => m.capsule_id), [memberships]);
  const ownedCount = useMemo(
    () => memberships.filter((m) => m.role === "owner").length,
    [memberships]
  );

  const { data: contributionCount } = useQuery({
    queryKey: ["dashboard-memory-count", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .in("capsule_id", capsuleIds);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: recentMemories } = useQuery({
    queryKey: ["dashboard-recent-memories", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, title, event_date, capsule_id, created_at")
        .in("capsule_id", capsuleIds)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;
      return data ?? [];
    },
  });

  const statCards = [
    { label: "Capsules Joined", value: memberships.length, icon: FolderHeart },
    { label: "Owned Capsules", value: ownedCount, icon: ShieldCheck },
    {
      label: "Memories in My Capsules",
      value: contributionCount ?? 0,
      icon: PenSquare,
    },
  ];

  const hasCapsules = memberships.length > 0;

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-6xl space-y-8">
        <section className="account-card rounded-3xl p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-primary/80">Dashboard</p>
          <h1 className="font-display text-4xl mt-1">Welcome to OTC</h1>
          <p className="account-muted mt-2">
            Your account-first home for memory spaces, shared stories, and private capsules.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/app/capsules">
              <Button className="rounded-full">Open My Capsules</Button>
            </Link>
            {activeCapsule && (
              <Link to={`/capsule/${activeCapsule.id}/home`}>
                <Button variant="outline" className="rounded-full">
                  Continue Active Capsule
                </Button>
              </Link>
            )}
          </div>
        </section>

        {!hasCapsules && (
        <section className="account-card rounded-3xl border-dashed p-8 text-center">
            <h2 className="font-display text-3xl">Start your first capsule</h2>
            <p className="account-muted mt-2">
              You are all set with your account. Now create a capsule or join one with an invite code.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Link to="/app/capsules/new">
                <Button className="rounded-full">Create Capsule</Button>
              </Link>
              <Link to="/app/capsules/join">
                <Button variant="outline" className="rounded-full">
                  Join Capsule
                </Button>
              </Link>
            </div>
          </section>
        )}

        <section className="grid md:grid-cols-3 gap-4">
          {statCards.map((card) => (
            <article key={card.label} className="account-card rounded-2xl p-5">
              <card.icon className="w-5 h-5 text-primary mb-3" />
              <p className="text-3xl font-display">{card.value}</p>
              <p className="text-sm account-muted">{card.label}</p>
            </article>
          ))}
        </section>

        <section className="account-card rounded-3xl p-6">
          <h2 className="font-display text-2xl">Recent Memories</h2>
          <p className="account-muted text-sm mt-1">
            Latest additions across all your capsules.
          </p>
          <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {recentMemories?.map((memory) => {
              const sourceCapsule = memberships.find(
                (membership) => membership.capsule_id === memory.capsule_id
              )?.capsule;

              return (
                <article key={memory.id} className="account-soft-card rounded-xl p-3">
                  <p className="font-medium truncate">{memory.title}</p>
                  <p className="text-xs account-muted mt-1">
                    {sourceCapsule?.name ?? "Capsule"} - {new Date(memory.event_date).toLocaleDateString()}
                  </p>
                  <Link
                    to={`/capsule/${memory.capsule_id}/timeline`}
                    className="inline-block mt-2 text-xs text-primary"
                  >
                    Open timeline
                  </Link>
                </article>
              );
            })}
            {(recentMemories?.length ?? 0) === 0 && (
              <p className="text-sm account-muted">No memories yet. Add your first one from a capsule.</p>
            )}
          </div>
        </section>

        <section className="account-card rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Recent Capsule Activity</h2>
            <Clock3 className="w-4 h-4 account-muted" />
          </div>
          <div className="mt-4 space-y-2">
            {memberships.slice(0, 5).map((membership) => (
              <button
                key={membership.id}
                className="account-soft-card w-full rounded-xl p-3 text-left transition-colors hover:brightness-110"
                onClick={() => setActiveCapsuleId(membership.capsule_id)}
              >
                <p className="font-medium">{membership.capsule.name}</p>
                <p className="text-xs account-muted capitalize">
                  {membership.role} - {membership.capsule.type} capsule
                </p>
              </button>
            ))}
            {memberships.length === 0 && (
              <p className="text-sm account-muted">
                No capsules yet. Create or join one from My Capsules.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
