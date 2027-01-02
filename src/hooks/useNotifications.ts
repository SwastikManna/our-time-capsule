import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { PersonLite } from "@/lib/people";

export type AppNotification = {
  id: string;
  user_id: string;
  actor_id: string | null;
  capsule_id: string;
  event_id: string | null;
  type: "memory_created" | "perspective_added" | "nudge" | string;
  read_at: string | null;
  created_at: string;
  actor?: PersonLite | null;
  event?: { title: string } | null;
  capsule?: { name: string } | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

const PING_TOASTS: Record<string, string> = {
  memory_created: "A new memory was added — share your side ♡",
  perspective_added: "Someone shared their side of a memory ♡",
  nudge: "You were nudged to add your side of a memory",
};

/** Reads the signed-in member's pings and lets them mark everything read. */
function useNotificationsQuery() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select(
          "*, actor:profiles!notifications_actor_id_fkey(display_name, username, avatar_url), event:events(title), capsule:capsules(name)"
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return ((data ?? []) as unknown as Array<Record<string, unknown>>).map((row) => ({
        ...(row as AppNotification),
        actor: one(row.actor as PersonLite | PersonLite[] | null),
        event: one(row.event as { title: string } | { title: string }[] | null),
        capsule: one(row.capsule as { name: string } | { name: string }[] | null),
      }));
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => {
      if (user) void qc.invalidateQueries({ queryKey: ["notifications", user.id] });
    },
  });

  const notifications = query.data ?? [];
  return {
    ...query,
    notifications,
    unreadCount: notifications.filter((item) => !item.read_at).length,
    markAllRead,
  };
}

/** Same pings, without the live toast subscription (for panels and pages). */
export function useNotificationsFeed() {
  return useNotificationsQuery();
}

/** Pings for the signed-in member, kept live through Realtime with a toast while online. */
export function useNotifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const data = useNotificationsQuery();

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifications-${user.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const row = payload.new as AppNotification;
          if (row.actor_id === user.id) return;
          const message = PING_TOASTS[row.type];
          if (message) {
            toast(message, {
              action: row.event_id
                ? {
                    label: "Open",
                    onClick: () => {
                      window.location.assign(`/capsule/${row.capsule_id}/timeline?memory=${row.event_id}`);
                    },
                  }
                : undefined,
            });
          }
          void qc.invalidateQueries({ queryKey: ["notifications", user.id] });
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, qc]);

  return data;
}
