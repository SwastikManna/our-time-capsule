import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy, Heart, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type CapsuleMemberProfile = {
  display_name: string | null;
  email: string;
};

type CapsuleMemberRow = {
  id: string;
  role: string;
  profile: CapsuleMemberProfile | null;
};

export default function CapsuleOverview() {
  const { activeCapsule, isCapsuleOwner } = useAuth();

  const { data: members } = useQuery({
    queryKey: ["capsule-members", activeCapsule?.id],
    enabled: !!activeCapsule?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select("id, role, profile:profiles(display_name, email)")
        .eq("capsule_id", activeCapsule!.id)
        .order("joined_at", { ascending: true });

      if (error) throw error;
      return (data ?? []) as CapsuleMemberRow[];
    },
  });

  const memberLabel = useMemo(() => {
    const count = members?.length ?? 0;

    if (activeCapsule?.type === "couple") {
      return `${count} / 2 joined`;
    }

    return `${count} ${count === 1 ? "member" : "members"}`;
  }, [activeCapsule?.type, members?.length]);

  const invitedText =
    activeCapsule?.type === "couple"
      ? "Invite your partner with this private code."
      : "Invite your people with this shared capsule code.";
  const canInvite = isCapsuleOwner || !!activeCapsule?.allow_member_invites;

  const copyCode = async () => {
    if (!activeCapsule?.invite_code) return;

    const code = activeCapsule.invite_code;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
        toast.success("Invite code copied");
        return;
      }

      const textArea = document.createElement("textarea");
      textArea.value = code;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const copied = document.execCommand("copy");
      document.body.removeChild(textArea);

      if (copied) {
        toast.success("Invite code copied");
        return;
      }

      window.prompt("Copy this invite code:", code);
      toast.success("Invite code copied");
    } catch {
      window.prompt("Copy this invite code:", code);
      toast.info("Clipboard access is limited here, so the code is shown for manual copy.");
    }
  };

  const shareCode = async () => {
    if (!activeCapsule?.invite_code) return;

    const shareText =
      activeCapsule.type === "couple"
        ? `Join my capsule "${activeCapsule.name}" with this code: ${activeCapsule.invite_code}`
        : `Join our group capsule "${activeCapsule.name}" with this code: ${activeCapsule.invite_code}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: activeCapsule.name,
          text: shareText,
        });
        return;
      } catch {
        // fall through to copy if the user closes share sheet
      }
    }

    await copyCode();
  };

  if (!activeCapsule) return null;

  return (
    <div className="glass-card-strong rounded-3xl p-6 sm:p-7 border border-border/60 shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/14 border border-primary/20 flex items-center justify-center">
              {activeCapsule.type === "couple" ? (
                <Heart className="w-5 h-5 text-primary fill-primary" />
              ) : (
                <Users className="w-5 h-5 text-primary" />
              )}
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-primary/80">
                {activeCapsule.type === "couple" ? "Couple Capsule" : "Group Capsule"}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                {activeCapsule.name}
              </h2>
            </div>
          </div>

          <p className="text-sm text-muted-foreground max-w-2xl">
            {invitedText}
          </p>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary">
              {memberLabel}
            </span>
            {activeCapsule.type === "couple" && (members?.length ?? 0) >= 2 && (
              <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                Capsule full
              </span>
            )}
          </div>
        </div>

        {canInvite && (
          <div className="lg:min-w-[280px] rounded-3xl border border-border/70 bg-background/45 p-4 space-y-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1">
                Invite Code
              </p>
              <p className="font-mono text-xl tracking-[0.28em] text-foreground">
                {activeCapsule.invite_code}
              </p>
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="rounded-full flex-1" onClick={() => void copyCode()}>
                <Copy className="w-4 h-4" />
                Copy
              </Button>
              <Button type="button" variant="romantic" size="sm" className="rounded-full flex-1" onClick={() => void shareCode()}>
                <Share2 className="w-4 h-4" />
                Share
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {isCapsuleOwner
                ? "You control who gets invited into this capsule."
                : "The owner has enabled member invites for this capsule."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
