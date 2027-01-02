import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { PersonLite } from "@/lib/people";

export type CapsuleMemberInfo = {
  user_id: string;
  role: string;
  profile: PersonLite & { id: string };
};

/** Everyone in the active capsule, with the small slice of profile the UI shows. */
export function useCapsuleMembers() {
  const { activeCapsule } = useAuth();
  const capsuleId = activeCapsule?.id;

  return useQuery({
    queryKey: ["capsule-members", capsuleId],
    enabled: !!capsuleId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select(
          "user_id, role, profile:profiles!capsule_members_user_id_fkey(id, display_name, username, avatar_url)"
        )
        .eq("capsule_id", capsuleId!);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Array<{
        user_id: string;
        role: string;
        profile: CapsuleMemberInfo["profile"] | CapsuleMemberInfo["profile"][] | null;
      }>;
      return rows.map((row) => ({
        user_id: row.user_id,
        role: row.role,
        profile: (Array.isArray(row.profile) ? row.profile[0] : row.profile) ?? {
          id: row.user_id,
          display_name: "Member",
          username: null,
          avatar_url: null,
        },
      }));
    },
  });
}
