import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  Copy,
  OctagonAlert,
  Pencil,
  Settings,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import "./SettingsPage.css";
import "./SettingsMerged.css";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import { useAuth } from "@/hooks/useAuth";
import { useCustomPageImage } from "@/hooks/useCustomPageImage";
import { useMood } from "@/hooks/useMood";
import {
  GROUP_PRESET_THEME_BACKGROUNDS,
  PRESET_THEME_BACKGROUNDS,
} from "@/lib/presetThemeBackgrounds";
import { supabase } from "@/integrations/supabase/client";
import { collectCapsuleFiles, removeStoredFiles } from "@/lib/storageCleanup";
import { cn } from "@/lib/utils";
import groupHeroBg from "@/assets/group-hero.jpg";

type CapsuleMemberProfile = {
  id: string;
  display_name: string | null;
  email: string;
  avatar_url: string | null;
};

type CapsuleMemberRow = {
  id: string;
  role: string;
  user_id: string;
  profile: CapsuleMemberProfile | null;
};

type SettingsSectionId = "members" | "danger";

type AssignableRole = "member" | "admin";

const roleChoices: { role: AssignableRole; label: string; hint: string }[] = [
  { role: "member", label: "Member", hint: "Can add and view memories" },
  { role: "admin", label: "Admin", hint: "Can also rename the capsule, change how it looks and invite people" },
];

const sections: {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "members", label: "Members & Invites", description: "Who is in your capsule and how to add more", icon: Users },
  { id: "danger", label: "Danger Zone", description: "Permanently delete capsule", icon: OctagonAlert },
];

export default function SettingsPage() {
  const {
    activeCapsule,
    isCapsuleOwner,
    isCapsuleAdmin,
    refreshCapsules,
    user,
  } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("section");
  const [capsuleName, setCapsuleName] = useState(activeCapsule?.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [selectedProfile, setSelectedProfile] = useState<{
    id: string;
    name: string | null;
    avatarUrl: string | null;
  } | null>(null);

  useEffect(() => {
    setCapsuleName(activeCapsule?.name ?? "");
  }, [activeCapsule?.name]);

  const { data: members } = useQuery({
    queryKey: ["capsule-settings-members", activeCapsule?.id],
    enabled: !!activeCapsule?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select("id, role, user_id, profile:profiles(id, display_name, email, avatar_url)")
        .eq("capsule_id", activeCapsule!.id)
        .order("joined_at", { ascending: true });

      if (error) throw error;
      return (data ?? []) as CapsuleMemberRow[];
    },
  });

  const updateCapsuleNameMutation = useMutation({
    mutationFn: async () => {
      if (!activeCapsule?.id) throw new Error("No active capsule found");

      const trimmedName = capsuleName.trim();
      if (!trimmedName) throw new Error("Capsule name cannot be empty");

      const { error } = await supabase
        .from("capsules")
        .update({ name: trimmedName })
        .eq("id", activeCapsule.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Capsule name updated");
      setEditingName(false);
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update capsule name");
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: AssignableRole }) => {
      const { data, error } = await supabase
        .from("capsule_members")
        .update({ role })
        .eq("id", memberId)
        .select("id");

      if (error) throw error;
      // A blocked update returns no rows instead of an error.
      if (!data || data.length === 0) {
        throw new Error("The role was not changed. The latest database update may not be applied yet.");
      }
    },
    onSuccess: async (_data, variables) => {
      toast.success(variables.role === "admin" ? "Now an admin" : "Now a member");
      await queryClient.invalidateQueries({ queryKey: ["capsule-settings-members"] });
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not change the role");
    },
  });

  const startEditingName = () => {
    setCapsuleName(activeCapsule?.name ?? "");
    setEditingName(true);
  };

  const cancelEditingName = () => {
    setCapsuleName(activeCapsule?.name ?? "");
    setEditingName(false);
  };

  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.from("capsule_members").delete().eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Member removed");
      await queryClient.invalidateQueries({ queryKey: ["capsule-settings-members"] });
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not remove member");
    },
  });

  const deleteCapsuleMutation = useMutation({
    mutationFn: async () => {
      if (!activeCapsule?.id) throw new Error("No active capsule found");

      // Collect file paths first (they can't be queried after the rows are gone), delete the rows,
      // then remove the files so a failed delete never wipes files from a capsule that still exists.
      const files = await collectCapsuleFiles(activeCapsule.id);

      const { error } = await supabase.from("capsules").delete().eq("id", activeCapsule.id);
      if (error) throw error;

      await removeStoredFiles(files);
    },
    onSuccess: async () => {
      toast.success("Capsule deleted");
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not delete capsule");
    },
  });

  const copyCode = async () => {
    if (!activeCapsule?.invite_code) return;

    const code = activeCapsule.invite_code;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = code;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (!copied) {
          window.prompt("Copy this invite code:", code);
        }
      }

      toast.success("Invite code copied");
    } catch {
      window.prompt("Copy this invite code:", code);
      toast.info("Manual copy opened");
    }
  };

  // The profile menu links to a section (?section=members). All sections are on this one page, so scroll to it.
  useEffect(() => {
    const target = requested === "invites" ? "members" : requested;
    if (!activeCapsule?.id || !target || !sections.some((item) => item.id === target)) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`settings-${target}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [requested, activeCapsule?.id]);

  const customImage = useCustomPageImage("settings");
  const { mood } = useMood();
  const isGroupCapsule = activeCapsule?.type === "group";
  const settingsBackground =
    customImage ??
    (mood !== "custom"
      ? isGroupCapsule
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ??
    (isGroupCapsule ? groupHeroBg : "/capsule-hero.jpg");

  if (!activeCapsule) return null;

  // Owners and admins can invite people, so only they see the invite code.
  const canInvite = isCapsuleAdmin && !!activeCapsule.invite_code;

  const contentById: Record<SettingsSectionId, React.ReactNode> = {
    members: (
      <div className="space-y-3">
        {members?.map((member) => {
          const isSelf = member.user_id === user?.id;
          const displayNameValue =
            member.profile?.display_name ||
            member.profile?.email?.split("@")[0] ||
            "Unnamed member";

          return (
            <div
              key={member.id}
              className="rounded-2xl border border-border/60 bg-background/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    if (!member.profile?.id) return;
                    setSelectedProfile({
                      id: member.profile.id,
                      name: displayNameValue,
                      avatarUrl: member.profile.avatar_url ?? null,
                    });
                  }}
                  className="flex items-center gap-2 text-sm font-semibold text-foreground truncate rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Avatar className="h-8 w-8 border border-border/60">
                    <AvatarImage src={member.profile?.avatar_url || ""} alt={displayNameValue} />
                    <AvatarFallback className="text-[10px]">
                      {displayNameValue.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">
                    {displayNameValue}
                    {isSelf ? " (You)" : ""}
                  </span>
                </button>
                <p className="text-xs text-muted-foreground truncate">
                  {member.profile?.email ?? "No email available"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {isCapsuleOwner && member.role !== "owner" ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        disabled={updateRoleMutation.isPending}
                        aria-label={`Change role for ${displayNameValue}`}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-primary hover:bg-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                      >
                        {member.role}
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-64 border-white/15 bg-[rgba(14,8,28,0.96)] text-[#fbeedd] backdrop-blur-md"
                    >
                      {roleChoices.map((choice) => (
                        <DropdownMenuItem
                          key={choice.role}
                          className="flex items-start gap-2 focus:bg-white/10 focus:text-[#fbeedd]"
                          onSelect={() => {
                            if (member.role !== choice.role) {
                              updateRoleMutation.mutate({ memberId: member.id, role: choice.role });
                            }
                          }}
                        >
                          <Check
                            className={cn("mt-0.5 h-4 w-4 flex-none", member.role !== choice.role && "opacity-0")}
                          />
                          <span>
                            <span className="block text-sm font-semibold">{choice.label}</span>
                            <span className="block text-xs opacity-70">{choice.hint}</span>
                          </span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span className="rounded-full bg-primary/12 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-primary">
                    {member.role}
                  </span>
                )}
                {isCapsuleOwner && member.role !== "owner" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-destructive hover:text-destructive"
                    onClick={() => removeMemberMutation.mutate(member.id)}
                    disabled={removeMemberMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    ),
    danger: (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-destructive/35 bg-destructive/8 p-5 space-y-3">
                    <div className="flex items-start gap-3">
                      <OctagonAlert className="w-5 h-5 text-destructive mt-0.5" />
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-foreground">Delete This Capsule</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                          This will permanently delete the capsule, all memories, all uploaded images, and all member access attached to it.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-destructive/25 bg-background/45 p-4">
                      <p className="text-sm font-semibold text-destructive">This action cannot be undone.</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        Once deleted, the data is non-retrievable. There is no restore button, no archive copy, and no recovery flow in the app.
                      </p>
                    </div>

                    {isCapsuleOwner ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="delete-confirmation">
                            Type <span className="font-mono">{activeCapsule.name}</span> to confirm deletion
                          </Label>
                          <Input
                            id="delete-confirmation"
                            value={deleteConfirmation}
                            onChange={(e) => setDeleteConfirmation(e.target.value)}
                            placeholder={activeCapsule.name}
                            className="rounded-full h-12"
                          />
                        </div>

                        <Button
                          type="button"
                          variant="destructive"
                          className="rounded-full"
                          disabled={
                            deleteCapsuleMutation.isPending ||
                            deleteConfirmation.trim() !== activeCapsule.name
                          }
                          onClick={() => deleteCapsuleMutation.mutate()}
                        >
                          <Trash2 className="w-4 h-4" />
                          {deleteCapsuleMutation.isPending ? "Deleting..." : "Delete Capsule Forever"}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Only the owner can delete this capsule.
                      </p>
                    )}
                  </div>
                </div>
    ),
  };

  return (
    <div className="otc-set">
      <img src={settingsBackground} alt="" className="otc-set-bg" />
      <div className="otc-set-shade" aria-hidden="true" />
      <div className="otc-set-inner">
        <header className="otc-set-head">
          <Settings className="otc-set-gear" />
          <h1>
            <i aria-hidden="true" />
            Capsule Settings
            <i aria-hidden="true" />
          </h1>
        </header>

        <div className="otc-set-card">
          <div className="otc-set-scroll">
            <section className="otc-set-block otc-set-name-block">
              {editingName ? (
                <form
                  className="otc-set-name-edit"
                  onSubmit={(event) => {
                    event.preventDefault();
                    updateCapsuleNameMutation.mutate();
                  }}
                >
                  <Input
                    autoFocus
                    value={capsuleName}
                    onChange={(e) => setCapsuleName(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && cancelEditingName()}
                    aria-label="Capsule name"
                    className="rounded-full"
                  />
                  <Button
                    type="submit"
                    variant="romantic"
                    size="icon"
                    className="rounded-full h-10 w-10 flex-none"
                    aria-label="Save capsule name"
                    disabled={
                      updateCapsuleNameMutation.isPending ||
                      !capsuleName.trim() ||
                      capsuleName.trim() === activeCapsule.name
                    }
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-full h-10 w-10 flex-none"
                    aria-label="Cancel renaming"
                    onClick={cancelEditingName}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </form>
              ) : (
                <div className="otc-set-name">
                  <h2>{activeCapsule.name}</h2>
                  {isCapsuleAdmin && (
                    <button
                      type="button"
                      onClick={startEditingName}
                      aria-label="Rename capsule"
                      title="Rename capsule"
                      className="otc-set-name-pen"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </section>

            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <section
                  key={section.id}
                  id={`settings-${section.id}`}
                  className={cn("otc-set-block", section.id === "danger" && "is-danger")}
                >
                  <div className="otc-set-main-head">
                    <Icon className="otc-set-item-icon" />
                    <div>
                      <h2>{section.label}</h2>
                      <p>{section.description}</p>
                    </div>
                    {section.id === "members" && canInvite && (
                      <div className="otc-set-invite">
                        <span className="otc-set-invite-code" aria-label="Invite code">
                          {activeCapsule.invite_code}
                        </span>
                        <button
                          type="button"
                          className="otc-set-invite-copy"
                          onClick={() => void copyCode()}
                          aria-label="Copy invite code"
                        >
                          <Copy className="w-4 h-4" />
                          Copy
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="otc-set-body">{contentById[section.id]}</div>
                </section>
              );
            })}
          </div>
        </div>
      </div>

      <PublicProfileDialog
        userId={selectedProfile?.id ?? null}
        open={!!selectedProfile}
        onOpenChange={(open) => !open && setSelectedProfile(null)}
        initialName={selectedProfile?.name}
        initialAvatarUrl={selectedProfile?.avatarUrl}
      />
    </div>
  );
}
