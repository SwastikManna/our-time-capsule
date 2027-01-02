import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export type FeedItem = {
  id: string;
  type: "memory" | "member";
  capsuleId: string;
  capsuleName: string;
  title: string;
  at: string;
  /** True for things the signed-in person did themselves, which should never count as "new". */
  mine: boolean;
};

export type NotificationPrefs = {
  memoryAdds: boolean;
  memberJoins: boolean;
  weeklyDigest: boolean;
};

export const NOTIFICATION_PREFS_KEY = "otc-notification-prefs";
const SEEN_EVENT = "otc-activity-seen";

export function readNotificationPrefs(): NotificationPrefs {
  const fallback: NotificationPrefs = { memoryAdds: true, memberJoins: true, weeklyDigest: false };
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      memoryAdds: parsed.memoryAdds ?? fallback.memoryAdds,
      memberJoins: parsed.memberJoins ?? fallback.memberJoins,
      weeklyDigest: parsed.weeklyDigest ?? fallback.weeklyDigest,
    };
  } catch {
    return fallback;
  }
}

const seenKey = (userId: string) => `otc-activity-seen:${userId}`;

function readSeenAt(userId: string): number {
  try {
    const raw = localStorage.getItem(seenKey(userId));
    if (raw) return Number(raw) || 0;
    // First time on this device: start counting from now, so old history doesn't light the bell.
    const now = Date.now();
    localStorage.setItem(seenKey(userId), String(now));
    return now;
  } catch {
    return Date.now();
  }
}

/** Recent memories and joins across every capsule the person belongs to. */
export function useActivityFeed(refetchMs?: number) {
  const { memberships, user } = useAuth();
  const capsuleIds = useMemo(() => memberships.map((m) => m.capsule_id), [memberships]);

  return useQuery({
    queryKey: ["activity-feed", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    refetchInterval: refetchMs,
    queryFn: async () => {
      const [eventsResult, membersResult] = await Promise.all([
        supabase
          .from("events")
          .select("id, title, capsule_id, created_at, created_by")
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

      const capsuleNameMap = new Map(memberships.map((m) => [m.capsule_id, m.capsule.name]));

      const eventItems: FeedItem[] = (eventsResult.data ?? []).map((event) => ({
        id: `event-${event.id}`,
        type: "memory",
        capsuleId: event.capsule_id,
        capsuleName: capsuleNameMap.get(event.capsule_id) ?? "Capsule",
        title: event.title,
        at: event.created_at,
        mine: event.created_by === user?.id,
      }));

      const memberItems: FeedItem[] = (membersResult.data ?? []).map((row) => ({
        id: `member-${row.id}`,
        type: "member",
        capsuleId: row.capsule_id,
        capsuleName: capsuleNameMap.get(row.capsule_id) ?? "Capsule",
        title: row.user_id === user?.id ? "You joined this capsule" : "A member joined this capsule",
        at: row.joined_at,
        mine: row.user_id === user?.id,
      }));

      return [...eventItems, ...memberItems]
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
        .slice(0, 40);
    },
  });
}

/** Tells the bell that everything up to now has been looked at. */
export function markActivitySeen(userId: string) {
  try {
    localStorage.setItem(seenKey(userId), String(Date.now()));
  } catch {
    /* storage can be unavailable; the dot just stays until next time */
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
}

/** True when something new has happened since the notifications page was last opened. */
export function useHasUnreadActivity() {
  const { user } = useAuth();
  const { data } = useActivityFeed(60_000);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((value) => value + 1), []);
  useEffect(() => {
    window.addEventListener(SEEN_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SEEN_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return useMemo(() => {
    if (!user || !data) return false;
    const seenAt = readSeenAt(user.id);
    const prefs = readNotificationPrefs();
    return data.some((item) => {
      if (item.mine) return false;
      if (item.type === "memory" && !prefs.memoryAdds) return false;
      if (item.type === "member" && !prefs.memberJoins) return false;
      return new Date(item.at).getTime() > seenAt;
    });
    // `tick` makes this re-read the saved "seen" time after the page marks things as seen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, data, tick]);
}
