import type { Event } from "@/hooks/useEvents";

/**
 * The person who started a memory (or a capsule admin) can edit its shared shell, photos and delete it.
 * Everyone else can only edit their own side.
 */
export function canManageMemory(
  event: Pick<Event, "created_by">,
  userId: string | null | undefined,
  isCapsuleAdmin: boolean
) {
  if (event.created_by) return event.created_by === userId || isCapsuleAdmin;
  return isCapsuleAdmin;
}
