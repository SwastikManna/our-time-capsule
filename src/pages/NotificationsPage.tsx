import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bell, Clock3, PenSquare, UserPlus2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  NOTIFICATION_PREFS_KEY,
  markActivitySeen,
  readNotificationPrefs,
  useActivityFeed,
  type NotificationPrefs,
} from "@/hooks/useActivityFeed";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function NotificationsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(readNotificationPrefs);
  const { data: feedItems } = useActivityFeed();

  useEffect(() => {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Opening this page counts as seeing everything, so the bell's blue dot goes away.
  useEffect(() => {
    if (user) markActivitySeen(user.id);
  }, [user, feedItems]);

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-5xl">
        <section className="account-card rounded-3xl p-6">
          <h1 className="font-display text-4xl">Notifications</h1>
          <p className="account-muted mt-2">
            What\u2019s new across your capsules, and how you want to hear about it.
          </p>

          <Tabs defaultValue="feed" className="mt-6">
            <TabsList>
              <TabsTrigger value="feed">Recent</TabsTrigger>
              <TabsTrigger value="notifications">Preferences</TabsTrigger>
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
