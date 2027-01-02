import type { Event, Perspective } from "@/hooks/useEvents";
import type { CapsuleMemberInfo } from "@/hooks/useCapsuleMembers";
import type { PersonLite } from "@/lib/people";
import { personName } from "@/lib/people";

export type Voice = {
  userId: string;
  name: string;
  profile: PersonLite & { id?: string };
  role?: string;
  perspective: Perspective | null;
  isCreator: boolean;
  /** True once the member has written (or, for old memories, is credited with) their side. */
  hasSide: boolean;
  isPending: boolean;
  emotion: string | null;
  story: string;
};

/**
 * Turns a memory and the capsule's members into an ordered list of voices:
 * the person who started the memory first, then everyone who added their side,
 * then the people still waiting to add theirs.
 */
export function buildVoices(
  event: Event,
  members: CapsuleMemberInfo[] | undefined,
  currentUserId?: string | null
): Voice[] {
  const perspectives = event.perspectives ?? [];
  const perspectiveByUser = new Map<string, Perspective>();
  for (const perspective of perspectives) perspectiveByUser.set(perspective.user_id, perspective);

  const memberByUser = new Map<string, CapsuleMemberInfo>();
  for (const member of members ?? []) memberByUser.set(member.user_id, member);

  const profileFor = (userId: string): { profile: PersonLite & { id?: string }; role?: string } => {
    const member = memberByUser.get(userId);
    if (member) return { profile: member.profile, role: member.role };
    const perspective = perspectiveByUser.get(userId);
    if (perspective?.profile) return { profile: { ...perspective.profile, id: userId } };
    if (userId === currentUserId) return { profile: { id: userId, display_name: "You" } };
    return { profile: { id: userId, display_name: "Member" } };
  };

  const creatorId = event.created_by ?? null;
  const coverEmotion =
    [...(event.images ?? [])].sort(
      (a, b) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0]?.emotion ?? null;

  // Legacy memories (from before perspectives existed) credit the creator's old description as their side.
  const legacyCreatorSide = !perspectiveByUser.size && !!(event.description?.trim() || coverEmotion);

  const orderedPerspectives = [...perspectives].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const orderedIds: string[] = [];
  const push = (id: string | null | undefined) => {
    if (!id || orderedIds.includes(id)) return;
    orderedIds.push(id);
  };

  push(creatorId);
  for (const perspective of orderedPerspectives) push(perspective.user_id);
  for (const member of members ?? []) push(member.user_id);

  return orderedIds.map((userId) => {
    const { profile, role } = profileFor(userId);
    const perspective = perspectiveByUser.get(userId) ?? null;
    const isCreator = userId === creatorId;
    const legacy = isCreator && legacyCreatorSide;
    const hasSide = !!perspective || legacy;
    return {
      userId,
      name: personName(profile, userId === currentUserId ? "You" : "Member"),
      profile,
      role,
      perspective,
      isCreator,
      hasSide,
      isPending: !hasSide,
      emotion: perspective?.emotion ?? (legacy ? coverEmotion : null),
      story: perspective?.story?.trim() ?? (legacy ? event.description?.trim() ?? "" : ""),
    };
  });
}

/** Finds the signed-in member's own voice (if they belong to the capsule). */
export function findOwnVoice(voices: Voice[], userId: string | null | undefined) {
  if (!userId) return null;
  return voices.find((voice) => voice.userId === userId) ?? null;
}
