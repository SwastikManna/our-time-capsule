import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bell, BellRing, CalendarRange, Clock3, PenSquare, UserPlus2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  NOTIFICATION_PREFS_KEY,
  markActivitySeen,
  readNotificationPrefs,
  useActivityFeed,
  type NotificationPrefs,
} from "@/hooks/useActivityFeed";
import { useNotificationsFeed, type AppNotification } from "@/hooks/useNotifications";
import { personName } from "@/lib/people";
import MemberAvatar from "@/components/MemberAvatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import "./NotificationsPanel.css";

function pingMessage(item: AppNotification) {
  const actor = personName(item.actor, "Someone");
  const memory = item.event?.title ? `“${item.event.title}”` : "a memory";
  if (item.type === "memory_created") return `${actor} started a new memory ${memory}`;
  if (item.type === "perspective_added") return `${actor} added their side to ${memory}`;
  if (item.type === "nudge") return `${actor} nudged you to add your side to ${memory}`;
  return `${actor} sent a ping about ${memory}`;
}

/** Recent pings, activity and notification preferences. Shown in the bell's popup and the notifications page. */
export default function NotificationsPanel({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(readNotificationPrefs);
  const { data: feedItems, isLoading, isError, refetch } = useActivityFeed();
  const {
    notifications,
    unreadCount,
    markAllRead,
    isLoading: pingsLoading,
    isError: pingsError,
  } = useNotificationsFeed();
  const markPingsRead = markAllRead.mutate;

  useEffect(() => {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Looking at the panel counts as seeing everything, so the bell's dot goes away.
  useEffect(() => {
    if (user) markActivitySeen(user.id);
  }, [user, feedItems]);

  // Opening the panel counts as reading the pings.
  useEffect(() => {
    if (unreadCount > 0) markPingsRead();
  }, [unreadCount, markPingsRead]);

  const weeklyDigest = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = (feedItems ?? []).filter((item) => new Date(item.at).getTime() >= cutoff);
    const memories = recent.filter((item) => item.type === "memory");
    const joins = recent.filter((item) => item.type === "member");
    const capsules = new Set(recent.map((item) => item.capsuleId));
    return { memories: memories.length, joins: joins.length, capsules: capsules.size };
  }, [feedItems]);

  const feedScrollClass = compact ? "mt-4" : "mt-0 flex-1 min-h-0 overflow-y-auto pr-1";
  const feedListClass = compact ? "space-y-2" : "otc-notif-feed mt-2";

  return (
    <div className={compact ? "otc-notif" : "otc-notif-page"}>
          <Tabs defaultValue="feed" className={compact ? undefined : "flex h-full min-h-0 flex-col"}>
            <TabsList className={compact ? undefined : "flex-none self-start"}>
              <TabsTrigger value="feed">Recent</TabsTrigger>
              <TabsTrigger value="notifications">Preferences</TabsTrigger>
            </TabsList>

            <TabsContent value="feed" className={feedScrollClass}>
              <section className="otc-pings mb-3" aria-label="Pings">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <BellRing className="w-4 h-4 text-primary" aria-hidden="true" />
                    Pings
                    {notifications.length > 0 && (
                      <span className="account-muted text-xs font-normal">
                        {unreadCount > 0 ? `${unreadCount} new` : `${notifications.length}`}
                      </span>
                    )}
                  </p>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="text-xs text-primary underline"
                      onClick={() => markPingsRead()}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {pingsLoading && (
                  <p className="mt-2 text-xs account-muted">Loading pings…</p>
                )}
                {pingsError && !pingsLoading && (
                  <p className="mt-2 text-xs account-muted">Couldn&apos;t load your pings.</p>
                )}
                {!pingsLoading && !pingsError && notifications.length === 0 && (
                  <p className="account-soft-card rounded-xl p-3 mt-2 text-xs account-muted">
                    No pings yet. When someone starts a memory or adds their side, it will show up here.
                  </p>
                )}
                {notifications.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {notifications.map((item) => (
                      <article
                        key={item.id}
                        className={`account-soft-card rounded-xl p-3 ${
                          item.read_at ? "" : "otc-ping-unread"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <MemberAvatar
                            person={item.actor}
                            name={personName(item.actor, "Someone")}
                            size="sm"
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium leading-snug [overflow-wrap:anywhere]">
                              {pingMessage(item)}
                            </p>
                            <p className="mt-0.5 text-xs account-muted">
                              {item.capsule?.name ?? "Capsule"} ·{" "}
                              {new Date(item.created_at).toLocaleString()}
                            </p>
                          </div>
                          <Link
                            className="flex-none text-xs text-primary"
                            to={
                              item.event_id
                                ? `/capsule/${item.capsule_id}/timeline?memory=${item.event_id}`
                                : `/capsule/${item.capsule_id}/home`
                            }
                          >
                            Open
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {prefs.weeklyDigest && (
                <article className="otc-notif-digest account-soft-card rounded-xl p-3 mb-2">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <CalendarRange className="w-4 h-4 text-primary" aria-hidden="true" />
                    Your week at a glance
                  </p>
                  <p className="mt-1 text-xs account-muted">
                    {weeklyDigest.memories === 0 && weeklyDigest.joins === 0
                      ? "A quiet week so far — nothing new in the last 7 days."
                      : `Last 7 days: ${weeklyDigest.memories} new ${
                          weeklyDigest.memories === 1 ? "memory" : "memories"
                        } and ${weeklyDigest.joins} new ${
                          weeklyDigest.joins === 1 ? "member" : "members"
                        } across ${weeklyDigest.capsules} ${
                          weeklyDigest.capsules === 1 ? "capsule" : "capsules"
                        }.`}
                  </p>
                </article>
              )}

              {isLoading && (
                <article className="account-card rounded-2xl border-dashed p-6 text-sm account-muted">
                  Loading recent activity…
                </article>
              )}

              {isError && !isLoading && (
                <article className="account-card rounded-2xl border-dashed p-6 text-sm account-muted">
                  Couldn&apos;t load your recent activity.{" "}
                  <button type="button" className="text-primary underline" onClick={() => void refetch()}>
                    Try again
                  </button>
                </article>
              )}

              <div className={feedListClass}>
                {feedItems?.map((item) => (
                  <article key={item.id} className="account-soft-card rounded-xl p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.type === "memory" ? (
                          <PenSquare className="w-4 h-4 flex-none text-primary mt-0.5" />
                        ) : (
                          <UserPlus2 className="w-4 h-4 flex-none text-primary mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.title}</p>
                          <p className="text-xs account-muted truncate">{item.capsuleName}</p>
                        </div>
                      </div>
                      <div className="text-right flex-none">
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
              </div>

              {!isLoading && !isError && (feedItems?.length ?? 0) === 0 && (
                <article className="account-card rounded-2xl border-dashed p-6 text-sm account-muted">
                  No recent updates yet. Once memories and members are active, your feed will appear here.
                </article>
              )}
            </TabsContent>

            <TabsContent
              value="notifications"
              className={compact ? "mt-4" : "mt-3 flex-1 min-h-0 overflow-y-auto pr-1"}
            >
              <div className="account-soft-card rounded-2xl p-4 space-y-5">
                <SettingRow
                  icon={<Bell className="w-4 h-4 text-primary" />}
                  title="Memory additions"
                  description="Show the bell dot when new memories are added in your capsules."
                  checked={prefs.memoryAdds}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, memoryAdds: checked }))}
                />
                <SettingRow
                  icon={<UserPlus2 className="w-4 h-4 text-primary" />}
                  title="Member joins"
                  description="Show the bell dot when someone joins a capsule you are in."
                  checked={prefs.memberJoins}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, memberJoins: checked }))}
                />
                <SettingRow
                  icon={<CalendarRange className="w-4 h-4 text-primary" />}
                  title="Weekly digest"
                  description="Show a 7-day summary at the top of Recent."
                  checked={prefs.weeklyDigest}
                  onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, weeklyDigest: checked }))}
                />
                <p className="text-xs account-muted">
                  Preferences are currently saved on this device. Server-synced notification settings can be added next.
                </p>
              </div>
            </TabsContent>
          </Tabs>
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
