import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Clock,
  Copy,
  LogOut,
  OctagonAlert,
  Save,
  Settings,
  Share2,
  Shield,
  Trash2,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AvatarCropUploadDialog from "@/components/profile/AvatarCropUploadDialog";
import "./SettingsPage.css";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { removeAccountFiles, removeCapsuleFiles } from "@/lib/storageCleanup";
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

type SettingsSectionId = "account" | "capsule" | "members" | "invites" | "timezone" | "danger";

const sections: {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "account", label: "Account", description: "Your profile details", icon: UserRound },
  { id: "capsule", label: "Capsule Access", description: "Manage who can join", icon: Shield },
  { id: "members", label: "Members", description: "People in your capsule", icon: Users },
  { id: "invites", label: "Invites", description: "Send and track invites", icon: Share2 },
  { id: "timezone", label: "Time Zone", description: "Set your preferred timezone", icon: Clock },
  { id: "danger", label: "Danger Zone", description: "Permanently delete capsule", icon: OctagonAlert },
];

const TIMEZONE_KEY = "otc-timezone";

function readTimezone() {
  try {
    return localStorage.getItem(TIMEZONE_KEY) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

function listTimezones() {
  const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
  try {
    const zones = supported ? supported("timeZone") : [];
    if (zones.length) return zones;
  } catch {
    /* fall through */
  }
  return ["UTC", readTimezone()];
}

export default function SettingsPage() {
  const {
    activeCapsule,
    isCapsuleOwner,
    profile,
    refreshCapsules,
    signOut,
    user,
  } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("section");
  const selectedSection: SettingsSectionId = sections.some((item) => item.id === requested)
    ? (requested as SettingsSectionId)
    : "account";
  const setSelectedSection = (id: SettingsSectionId) => setSearchParams({ section: id }, { replace: true });
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [username, setUsername] = useState((profile as { username?: string | null } | null)?.username ?? "");
  const [timezone, setTimezone] = useState(readTimezone);
  const [capsuleName, setCapsuleName] = useState(activeCapsule?.name ?? "");
  const [allowMemberInvites, setAllowMemberInvites] = useState(
    activeCapsule?.allow_member_invites ?? false
  );
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [accountDeleteConfirmation, setAccountDeleteConfirmation] = useState("");
  const [selectedProfile, setSelectedProfile] = useState<{
    id: string;
    name: string | null;
    avatarUrl: string | null;
  } | null>(null);

  useEffect(() => {
    setDisplayName(profile?.display_name ?? "");
  }, [profile?.display_name]);

  useEffect(() => {
    setUsername((profile as { username?: string | null } | null)?.username ?? "");
  }, [profile]);

  useEffect(() => {
    setAllowMemberInvites(activeCapsule?.allow_member_invites ?? false);
  }, [activeCapsule?.allow_member_invites]);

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

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("You must be signed in");

      const { error } = await supabase
        .from("profiles")
        .update({ display_name: displayName.trim() || null, username: username.trim() || null })
        .eq("id", user.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Account details updated");
      await refreshCapsules();
      await queryClient.invalidateQueries({ queryKey: ["capsule-settings-members"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update account details");
    },
  });

  const avatarMutation = useMutation({
    mutationFn: async (url: string) => {
      if (!user) throw new Error("You must be signed in");
      const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Profile photo updated");
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update profile photo");
    },
  });

  const updateInvitePermissionsMutation = useMutation({
    mutationFn: async (nextValue: boolean) => {
      if (!activeCapsule?.id) throw new Error("No active capsule found");

      const { error } = await supabase
        .from("capsules")
        .update({ allow_member_invites: nextValue })
        .eq("id", activeCapsule.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Invite permissions updated");
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update invite permissions");
      setAllowMemberInvites(activeCapsule?.allow_member_invites ?? false);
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
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update capsule name");
      setCapsuleName(activeCapsule?.name ?? "");
    },
  });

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

      // Remove the files first: once the capsule rows are gone there is no way to find them.
      await removeCapsuleFiles(activeCapsule.id);

      const { error } = await supabase.from("capsules").delete().eq("id", activeCapsule.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Capsule deleted");
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not delete capsule");
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      if (user) await removeAccountFiles(user.id);

      const { error } = await supabase.rpc("delete_current_user_account");
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Account deleted");
      await signOut();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not delete account");
    },
  });

  const memberCountLabel = useMemo(() => {
    const count = members?.length ?? 0;
    if (activeCapsule?.type === "couple") return `${count} / 2 members`;
    return `${count} ${count === 1 ? "member" : "members"}`;
  }, [activeCapsule?.type, members?.length]);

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

      toast.success("Invite code ready");
    } catch {
      window.prompt("Copy this invite code:", code);
      toast.info("Manual copy opened");
    }
  };

  const shareCode = async () => {
    if (!activeCapsule?.invite_code) return;

    const text =
      activeCapsule.type === "couple"
        ? `Join "${activeCapsule.name}" with this invite code: ${activeCapsule.invite_code}`
        : `Join our capsule "${activeCapsule.name}" with this invite code: ${activeCapsule.invite_code}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: activeCapsule.name, text });
        return;
      } catch {
        // fall through
      }
    }

    await copyCode();
  };

  if (!activeCapsule) return null;

  const currentSection = sections.find((section) => section.id === selectedSection)!;

  return (
    <div className="otc-set">
      <img src={activeCapsule.type === "group" ? groupHeroBg : "/capsule-hero.jpg"} alt="" className="otc-set-bg" />
      <div className="otc-set-shade" aria-hidden="true" />
      <div className="otc-set-inner">
        <header className="otc-set-head">
          <Settings className="otc-set-gear" />
          <h1>
            <i aria-hidden="true" />
            Settings
            <i aria-hidden="true" />
          </h1>
          <p>Manage your account, capsule access, and member permissions from one control panel.</p>
        </header>

        <div className="otc-set-card">
          <nav className="otc-set-tabs" aria-label="Settings sections">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={cn(selectedSection === section.id && "is-active")}
                onClick={() => setSelectedSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </nav>

          <div className="otc-set-grid">
            <aside className="otc-set-side">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setSelectedSection(section.id)}
                    className={cn("otc-set-item", selectedSection === section.id && "is-active")}
                  >
                    <Icon className="otc-set-item-icon" />
                    <span>
                      <b>{section.label}</b>
                      <em>{section.description}</em>
                    </span>
                  </button>
                );
              })}
            </aside>

            <section className="otc-set-main">
              <div className="otc-set-main-head">
                <currentSection.icon className="otc-set-item-icon" />
                <div>
                  <h2>{currentSection.label}</h2>
                  <p>{currentSection.description}</p>
                </div>
              </div>

              <div className="otc-set-body">
              {selectedSection === "account" && (
                <div className="otc-acct">
                  <div className="otc-acct-photo">
                    <Avatar className="otc-acct-avatar">
                      <AvatarImage src={(profile as { avatar_url?: string | null } | null)?.avatar_url || ""} alt="Profile" />
                      <AvatarFallback>
                        {(displayName || user?.email || "?").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {user && (
                      <AvatarCropUploadDialog
                        userId={user.id}
                        variant="badge"
                        onUploaded={(url) => avatarMutation.mutate(url)}
                        className="otc-acct-edit"
                      />
                    )}
                  </div>

                  <div className="otc-acct-fields">
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Pick a username"
                        className="rounded-full h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="display-name">Display name</Label>
                      <Input
                        id="display-name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="How you want your name to appear"
                        className="rounded-full h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input value={profile?.email ?? user?.email ?? ""} disabled className="rounded-full h-11 opacity-80" />
                    </div>
                  </div>

                  <div className="otc-acct-foot">
                    <div className="otc-set-divider" aria-hidden="true"><Sparkles /></div>
                    <div className="otc-acct-buttons">
                      <button
                        type="button"
                        className="otc-set-gold"
                        onClick={() => updateProfileMutation.mutate()}
                        disabled={updateProfileMutation.isPending}
                      >
                        <Save className="w-4 h-4" />
                        {updateProfileMutation.isPending ? "Saving..." : "Save Account Details"}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button type="button" className="otc-set-outline" onClick={() => void signOut()}>
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selectedSection === "capsule" && (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-border/70 bg-background/55 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.22em] text-primary/80 mb-1">
                          {activeCapsule.type === "couple" ? "Couple Capsule" : "Group Capsule"}
                        </p>
                        <h3 className="font-display text-3xl font-semibold">{activeCapsule.name}</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                          {memberCountLabel}
                        </p>
                      </div>
                      <span className="rounded-full bg-primary/12 px-3 py-1.5 text-xs font-semibold text-primary self-start">
                        {isCapsuleOwner ? "Owner" : "Member"}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {isCapsuleOwner
                        ? "You control who can invite new people and who stays inside this capsule."
                        : "The owner manages invites and member access for this capsule."}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-border/70 bg-background/55 p-5 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="capsule-name">Capsule name</Label>
                      <Input
                        id="capsule-name"
                        value={capsuleName}
                        onChange={(e) => setCapsuleName(e.target.value)}
                        disabled={!isCapsuleOwner}
                        className="rounded-full h-12"
                      />
                    </div>

                    {isCapsuleOwner ? (
                      <Button
                        type="button"
                        variant="romantic"
                        className="rounded-full"
                        onClick={() => updateCapsuleNameMutation.mutate()}
                        disabled={updateCapsuleNameMutation.isPending || capsuleName.trim() === activeCapsule.name}
                      >
                        {updateCapsuleNameMutation.isPending ? "Saving..." : "Save Capsule Name"}
                      </Button>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Only the owner can rename this capsule.
                      </p>
                    )}
                  </div>

                  <div className="rounded-3xl border border-border/70 bg-background/55 p-5 space-y-3">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Invite Access</p>
                    <p className="text-sm text-foreground">
                      {isCapsuleOwner
                        ? allowMemberInvites
                          ? "Members can also share the invite code."
                          : "Only you can invite new people."
                        : activeCapsule.allow_member_invites
                          ? "The owner has allowed members to invite others."
                          : "Only the owner can invite new people right now."}
                    </p>

                    {isCapsuleOwner && (
                      <Button
                        type="button"
                        variant={allowMemberInvites ? "secondary" : "outline"}
                        size="sm"
                        className="rounded-full"
                        onClick={() => {
                          const nextValue = !allowMemberInvites;
                          setAllowMemberInvites(nextValue);
                          updateInvitePermissionsMutation.mutate(nextValue);
                        }}
                        disabled={updateInvitePermissionsMutation.isPending}
                      >
                        {allowMemberInvites ? "Invites Open" : "Owner Only"}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {selectedSection === "members" && (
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
                          <span className="rounded-full bg-primary/12 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-primary">
                            {member.role}
                          </span>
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
              )}

              {selectedSection === "invites" && (
                <div className="space-y-5">
                  {(isCapsuleOwner || activeCapsule.allow_member_invites) ? (
                    <div className="rounded-3xl border border-border/70 bg-background/55 p-5 space-y-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground mb-1">
                          Invite Code
                        </p>
                        <p className="font-mono text-2xl tracking-[0.26em] text-foreground">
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

                      <p className="text-sm text-muted-foreground">
                        {isCapsuleOwner
                          ? "Share this code only with the people you want inside."
                          : "The owner has allowed members to use this invite code."}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-3xl border border-border/70 bg-background/55 p-5">
                      <p className="text-sm text-muted-foreground">
                        The owner has kept invites private for now. Ask them if someone new should be added.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedSection === "timezone" && (
                <div className="space-y-4 max-w-xl">
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Preferred time zone</Label>
                    <select
                      id="timezone"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="otc-select"
                    >
                      {listTimezones().map((zone) => (
                        <option key={zone} value={zone}>
                          {zone.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Saved on this device only for now.
                  </p>
                  <button
                    type="button"
                    className="otc-set-gold"
                    onClick={() => {
                      try {
                        localStorage.setItem(TIMEZONE_KEY, timezone);
                        toast.success("Time zone saved");
                      } catch {
                        toast.error("Could not save the time zone");
                      }
                    }}
                  >
                    <Save className="w-4 h-4" />
                    Save Time Zone
                  </button>
                </div>
              )}

              {selectedSection === "danger" && (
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

                  <div className="rounded-3xl border border-destructive/35 bg-destructive/8 p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <OctagonAlert className="w-5 h-5 text-destructive mt-0.5" />
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-foreground">Delete My Account Forever</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                          This removes your login, profile, capsule memberships, and personal access permanently.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-destructive/25 bg-background/45 p-4">
                      <p className="text-sm font-semibold text-destructive">This data is non-retrievable.</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        If you are the only person in a capsule, that capsule and its data will be deleted too. If other people remain, ownership will be passed forward automatically when possible.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="account-delete-confirmation">
                        Type <span className="font-mono">DELETE MY ACCOUNT</span> to confirm
                      </Label>
                      <Input
                        id="account-delete-confirmation"
                        value={accountDeleteConfirmation}
                        onChange={(e) => setAccountDeleteConfirmation(e.target.value)}
                        placeholder="DELETE MY ACCOUNT"
                        className="rounded-full h-12"
                      />
                    </div>

                    <Button
                      type="button"
                      variant="destructive"
                      className="rounded-full"
                      disabled={
                        deleteAccountMutation.isPending ||
                        accountDeleteConfirmation.trim() !== "DELETE MY ACCOUNT"
                      }
                      onClick={() => deleteAccountMutation.mutate()}
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleteAccountMutation.isPending ? "Deleting account..." : "Delete My Account Forever"}
                    </Button>
                  </div>
                </div>
              )}
              </div>
            </section>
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
