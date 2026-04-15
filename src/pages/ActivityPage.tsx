import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bell, Clock3, PenSquare, UserPlus2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

type FeedItem = {
  id: string;
  type: "memory" | "member";
  capsuleId: string;
  capsuleName: string;
  title: string;
  at: string;
};

type NotificationPrefs = {
  memoryAdds: boolean;
  memberJoins: boolean;
  weeklyDigest: boolean;
};

const PREFS_KEY = "otc-notification-prefs";

export default function ActivityPage() {
  const { memberships, user } = useAuth();
  const capsuleIds = useMemo(
    () => memberships.map((membership) => membership.capsule_id),
    [memberships]
  );

  const [prefs, setPrefs] = useState<NotificationPrefs>({
    memoryAdds: true,
    memberJoins: true,
    weeklyDigest: false,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
      setPrefs((prev) => ({
        memoryAdds: parsed.memoryAdds ?? prev.memoryAdds,
        memberJoins: parsed.memberJoins ?? prev.memberJoins,
        weeklyDigest: parsed.weeklyDigest ?? prev.weeklyDigest,
      }));
    } catch {
      // no-op
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const { data: feedItems } = useQuery({
    queryKey: ["activity-feed", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    queryFn: async () => {
      const [eventsResult, membersResult] = await Promise.all([
        supabase
          .from("events")
          .select("id, title, capsule_id, created_at")
          .in("capsule_id", capsuleIds)
          .order("created_at", { ascending: false })
          .limit(40),
        supabase
          .from("capsule_members")
          .select("id, capsule_id, joined_at, user_id")
          .in("capsule_id", capsuleIds)
          .order("joined_at", { ascending: false })
          .limit(40),
      ]);

      if (eventsResult.error) throw eventsResult.error;
      if (membersResult.error) throw membersResult.error;

      const capsuleNameMap = new Map(
        memberships.map((membership) => [membership.capsule_id, membership.capsule.name])
      );

      const eventItems: FeedItem[] = (eventsResult.data ?? []).map((event) => ({
        id: `event-${event.id}`,
        type: "memory",
        capsuleId: event.capsule_id,
        capsuleName: capsuleNameMap.get(event.capsule_id) ?? "Capsule",
        title: event.title,
        at: event.created_at,
      }));

      const memberItems: FeedItem[] = (membersResult.data ?? []).map((row) => ({
        id: `member-${row.id}`,
        type: "member",
        capsuleId: row.capsule_id,
        capsuleName: capsuleNameMap.get(row.capsule_id) ?? "Capsule",
        title:
          row.user_id === user?.id
            ? "You joined this capsule"
            : "A member joined this capsule",
        at: row.joined_at,
      }));

      return [...eventItems, ...memberItems]
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
        .slice(0, 40);
    },
  });

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-5xl">
        <section className="account-card rounded-3xl p-6">
          <h1 className="font-display text-4xl">Activity & Notifications</h1>
          <p className="account-muted mt-2">
            Track updates from all capsules and tune how you want to be notified.
          </p>

          <Tabs defaultValue="feed" className="mt-6">
            <TabsList>
              <TabsTrigger value="feed">Activity Feed</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
            </TabsList>

            <TabsContent value="feed" className="mt-4 space-y-2">
              {feedItems?.map((item) => (
                <article key={item.id} className="account-soft-card rounded-xl p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {item.type === "memory" ? (
                        <PenSquare className="w-4 h-4 text-primary mt-0.5" />
                      ) : (
                        <UserPlus2 className="w-4 h-4 text-primary mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs account-muted">{item.capsuleName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs account-muted flex items-center gap-1 justify-end">
                        <Clock3 className="w-3 h-3" />
                        {new Date(item.at).toLocaleString()}
                      </p>
                      <Link className="text-xs text-primary mt-1 inline-block" to={`/capsule/${item.capsuleId}/home`}>
                        Open capsule
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
              {(feedItems?.length ?? 0) === 0 && (
                <article className="account-card rounded-2xl border-dashed p-6 text-sm account-muted">
                  No recent updates yet. Once memories and members are active, your feed will appear here.
                </article>
              )}
            </TabsContent>

            <TabsContent value="notifications" className="mt-4">
              <div className="account-soft-card rounded-2xl p-4 space-y-5">
                <SettingRow
                  icon={<Bell className="w-4 h-4 text-primary" />}
                  title="Memory additions"
                  description="Notify when new memories are added in your capsules."
                  checked={prefs.memoryAdds}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, memoryAdds: checked }))}
                />
                <SettingRow
                  icon={<UserPlus2 className="w-4 h-4 text-primary" />}
                  title="Member joins"
                  description="Notify when someone joins a capsule you are in."
                  checked={prefs.memberJoins}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, memberJoins: checked }))}
                />
                <SettingRow
                  icon={<Clock3 className="w-4 h-4 text-primary" />}
                  title="Weekly digest"
                  description="Get a weekly summary of updates."
                  checked={prefs.weeklyDigest}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, weeklyDigest: checked }))}
                />
                <p className="text-xs account-muted">
                  Preferences are currently saved on this device. Server-synced notification settings can be added next.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </div>
  );
}

function SettingRow({
  icon,
  title,
  description,
  checked,
  onCheckedChange,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-2">
        <div className="mt-0.5">{icon}</div>
        <div>
          <Label className="text-sm font-medium">{title}</Label>
          <p className="text-xs account-muted mt-0.5">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
