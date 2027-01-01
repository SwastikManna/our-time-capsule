import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, LogOut, Pencil, Save, ShieldCheck, Trash2, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import AvatarLightbox from "@/components/profile/AvatarLightbox";
import AvatarCropUploadDialog from "@/components/profile/AvatarCropUploadDialog";
import { collectAccountFiles, removeStoredFiles } from "@/lib/storageCleanup";

type MemberRow = {
  capsule_id: string;
  user_id: string;
  user: {
    display_name: string | null;
    email: string | null;
    avatar_url: string | null;
    full_name: string | null;
    bio: string | null;
    phone: string | null;
    date_of_birth: string | null;
  } | null;
  capsule: { type: "couple" | "group"; name: string } | null;
};

type FriendProfile = {
  id: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  fullName: string | null;
  bio: string | null;
  phone: string | null;
  dateOfBirth: string | null;
};

export default function MyProfilePage() {
  const { profile, refreshCapsules, memberships, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const displayNameInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<FriendProfile | null>(null);
  const [avatarExpanded, setAvatarExpanded] = useState(false);
  const [avatarUploadStatus, setAvatarUploadStatus] = useState<
    "idle" | "processing" | "uploading" | "done" | "error"
  >("idle");

  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const capsuleIds = useMemo(
    () => memberships.map((membership) => membership.capsule_id),
    [memberships]
  );

  useEffect(() => {
    setFullName((profile as { full_name?: string | null })?.full_name ?? "");
    setDisplayName(profile?.display_name ?? "");
    setDateOfBirth((profile as { date_of_birth?: string | null })?.date_of_birth ?? "");
    setBio((profile as { bio?: string | null })?.bio ?? "");
    setPhone((profile as { phone?: string | null })?.phone ?? "");
    setAvatarUrl((profile as { avatar_url?: string | null })?.avatar_url ?? "");
  }, [profile]);

  useEffect(() => {
    if (!isEditing) return;
    const timer = window.setTimeout(() => {
      displayNameInputRef.current?.focus();
      displayNameInputRef.current?.select();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isEditing]);

  const { data: memberRows } = useQuery({
    queryKey: ["profile-member-network", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("capsule_members")
        .select("capsule_id, user_id, user:profiles(display_name, email, avatar_url, full_name, bio, phone, date_of_birth), capsule:capsules(type, name)")
        .in("capsule_id", capsuleIds);
      if (error) throw error;
      return (data ?? []) as MemberRow[];
    },
  });

  const network = useMemo(() => {
    const partnerCandidate = (memberRows ?? []).find(
      (row) => row.capsule?.type === "couple" && row.user_id !== user?.id
    );
    const partnerName = partnerCandidate?.user?.display_name || partnerCandidate?.user?.email || "Not linked yet";
    const partnerProfile = partnerCandidate
      ? {
          id: partnerCandidate.user_id,
          displayName: partnerCandidate.user?.display_name || partnerCandidate.user?.email || "Partner",
          email: partnerCandidate.user?.email ?? null,
          avatarUrl: partnerCandidate.user?.avatar_url ?? null,
          fullName: partnerCandidate.user?.full_name ?? null,
          bio: partnerCandidate.user?.bio ?? null,
          phone: partnerCandidate.user?.phone ?? null,
          dateOfBirth: partnerCandidate.user?.date_of_birth ?? null,
        }
      : null;

    const friendMap = new Map<string, FriendProfile>();
    for (const row of memberRows ?? []) {
      if (row.user_id === user?.id) continue;
      const displayLabel = row.user?.display_name || row.user?.full_name || row.user?.email;
      if (!displayLabel) continue;
      friendMap.set(row.user_id, {
        id: row.user_id,
        displayName: displayLabel,
        email: row.user?.email ?? null,
        avatarUrl: row.user?.avatar_url ?? null,
        fullName: row.user?.full_name ?? null,
        bio: row.user?.bio ?? null,
        phone: row.user?.phone ?? null,
        dateOfBirth: row.user?.date_of_birth ?? null,
      });
    }

    return {
      partnerName,
      partnerProfile,
      friends: Array.from(friendMap.values()).slice(0, 8),
    };
  }, [memberRows, user?.id]);

  const { data: memoriesContributed } = useQuery({
    queryKey: ["profile-memory-count", user?.id, capsuleIds.join(",")],
    enabled: !!user && capsuleIds.length > 0,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .in("capsule_id", capsuleIds);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error("No profile found");
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim() || null,
          full_name: fullName.trim() || null,
          date_of_birth: dateOfBirth || null,
          bio: bio.trim() || null,
          phone: phone.trim() || null,
          avatar_url: avatarUrl.trim() || null,
        })
        .eq("id", profile.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Profile updated");
      setIsEditing(false);
      await refreshCapsules();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not update profile");
    },
  });

  const resetDraftFromProfile = () => {
    setFullName((profile as { full_name?: string | null })?.full_name ?? "");
    setDisplayName(profile?.display_name ?? "");
    setDateOfBirth((profile as { date_of_birth?: string | null })?.date_of_birth ?? "");
    setBio((profile as { bio?: string | null })?.bio ?? "");
    setPhone((profile as { phone?: string | null })?.phone ?? "");
    setAvatarUrl((profile as { avatar_url?: string | null })?.avatar_url ?? "");
    setAvatarUploadStatus("idle");
  };

  const onCancelEdit = () => {
    resetDraftFromProfile();
    setIsEditing(false);
  };

  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/auth");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out");
    } finally {
      setSigningOut(false);
    }
  };

  const onDeleteAccount = async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      toast.error("Type DELETE to confirm account deletion");
      return;
    }
    setDeleting(true);
    try {
      // Collect file paths first (they can't be queried after the account is gone), delete the
      // account, then remove files so a failed delete never wipes data that still exists.
      const files = user ? await collectAccountFiles(user.id) : null;
      const { error } = await supabase.rpc("delete_current_user_account");
      if (error) throw error;
      if (files) await removeStoredFiles(files);
      toast.success("Account deleted permanently");
      await signOut();
      navigate("/auth");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete account");
    } finally {
      setDeleting(false);
    }
  };

  const onSaveProfile = () => {
    updateMutation.mutate();
  };

  return (
    <div className="app-account-shell min-h-[calc(100vh-4rem)] px-4 py-2 page-theme-bg">
      <div className="container mx-auto max-w-6xl space-y-4">
        <section className="grid lg:grid-cols-[0.95fr_1.05fr] gap-4">
          <article className="account-card rounded-3xl p-5">
            <div className="flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setAvatarExpanded(true)}
                className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Expand profile avatar"
              >
                <Avatar className={`${isEditing ? "h-20 w-20" : "h-28 w-28"} border border-rose-200/30`}>
                  <AvatarImage src={avatarUrl || ""} alt={displayName || "Profile"} />
                  <AvatarFallback className="text-3xl">
                    {(displayName || profile?.email || "U").slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
              {isEditing && user && (
                <div className="mt-2 w-full max-w-xs space-y-1.5">
                  <AvatarCropUploadDialog
                    userId={user.id}
                    onStatusChange={setAvatarUploadStatus}
                    onUploaded={(url) => {
                      setAvatarUrl(url);
                      toast.success("Cropped avatar ready. Click Save Profile to store it.");
                    }}
                    className="account-outline-btn rounded-full w-full justify-center"
                  />
                  <p className="text-xs account-muted text-center">
                    Max size: 8MB · {avatarUploadStatus === "uploading" ? "Uploading..." : avatarUploadStatus === "processing" ? "Preparing image..." : avatarUploadStatus === "done" ? "Upload complete." : avatarUploadStatus === "error" ? "Upload failed. Try again." : "Ready to upload."}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="account-soft-card rounded-xl p-3 text-center">
                <UsersRound className="w-4 h-4 mx-auto text-primary mb-1" />
                <p className="text-xs account-muted">Friends</p>
                <p className="font-display text-2xl">{network.friends.length}</p>
              </div>
              <div className="account-soft-card rounded-xl p-3 text-center">
                <ShieldCheck className="w-4 h-4 mx-auto text-primary mb-1" />
                <p className="text-xs account-muted">Memories</p>
                <p className="font-display text-2xl">{memoriesContributed ?? 0}</p>
              </div>
            </div>

            <div className="mt-2 space-y-1.5">
              <div className="account-soft-card rounded-xl p-3">
                <p className="text-xs uppercase tracking-[0.16em] account-muted">Partner</p>
                {network.partnerProfile ? (
                  <button
                    type="button"
                    onClick={() => setSelectedFriend(network.partnerProfile)}
                    className="mt-1 rounded-full border border-rose-200/25 px-2 py-1 text-sm bg-rose-50/10 hover:bg-rose-100/15 transition"
                  >
                    {network.partnerName}
                  </button>
                ) : (
                  <p className="mt-1">{network.partnerName}</p>
                )}
              </div>
              <div className="account-soft-card rounded-xl p-3">
                <p className="text-xs uppercase tracking-[0.16em] account-muted">Friends</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {network.friends.length === 0 ? (
                    <span className="text-sm account-muted">No friends linked yet</span>
                  ) : (
                    network.friends.map((friend) => (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => setSelectedFriend(friend)}
                        className="rounded-full border border-rose-200/25 px-2 py-1 text-xs bg-rose-50/10 hover:bg-rose-100/15 transition"
                      >
                        {friend.displayName}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </article>

          <article className="account-card rounded-3xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
              {!isEditing ? (
                <Button
                  className="account-outline-btn rounded-full shadow-[0_0_0_1px_hsl(var(--primary)/0.25),0_0_18px_hsl(var(--primary)/0.22)]"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil className="w-4 h-4 mr-1" />
                  Edit Data
                </Button>
              ) : (
                <>
                  <Button className="account-primary-btn rounded-full" onClick={onSaveProfile} disabled={updateMutation.isPending}>
                    <Save className="w-4 h-4 mr-1" />
                    {updateMutation.isPending ? "Saving..." : "Save Profile"}
                  </Button>
                  <Button className="account-outline-btn rounded-full" onClick={onCancelEdit} disabled={updateMutation.isPending}>
                    <X className="w-4 h-4 mr-1" />
                    Cancel Edit
                  </Button>
                </>
              )}
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <ProfileField label="Full Name" value={fullName || "Not set"} editing={isEditing}>
                <Input className="account-edit-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </ProfileField>

              <ProfileField label="Display Name" value={displayName || "Not set"} editing={isEditing}>
                <Input
                  ref={displayNameInputRef}
                  className="account-edit-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </ProfileField>

              <ProfileField label="Email" value={profile?.email ?? "-"} editing={false} />

              <ProfileField label="Date Joined" value={profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : "-"} editing={false}>
                <span />
              </ProfileField>

              <ProfileField label="Date Of Birth" value={dateOfBirth || "Not set"} editing={isEditing}>
                <Input className="account-edit-input" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
              </ProfileField>

              <ProfileField label="Phone" value={phone || "Not set"} editing={isEditing}>
                <Input className="account-edit-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </ProfileField>
            </div>

            <div className="mt-3">
              <ProfileField label="About Me" value={bio || "No bio added yet"} editing={isEditing}>
                <Textarea
                  className="account-edit-input min-h-[60px]"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                />
              </ProfileField>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
              <Button className="account-outline-btn rounded-full" onClick={() => setSignOutOpen(true)}>
                <LogOut className="w-4 h-4 mr-1" />
                Sign Out
              </Button>
              <Button
                className="rounded-full border border-red-400/40 bg-red-600/15 text-red-200 hover:bg-red-600/30"
                onClick={() => {
                  setConfirmText("");
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete Account
              </Button>
            </div>

          </article>
        </section>

      </div>

      <AlertDialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out?</AlertDialogTitle>
            <AlertDialogDescription>Do you really want to sign out of Our Time Capsule on this device?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={signingOut}>Stay signed in</AlertDialogCancel>
            <AlertDialogAction
              disabled={signingOut}
              onClick={(event) => {
                event.preventDefault();
                void onSignOut();
              }}
            >
              {signingOut ? "Signing out..." : "Yes, sign out"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="h-5 w-5" />
              Delete your account?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account, your profile and your files. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <p className="text-xs">
              Type <span className="font-semibold text-red-300">DELETE</span> to confirm.
            </p>
            <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="DELETE" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep my account</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-600/90"
              disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
              onClick={(event) => {
                event.preventDefault();
                void onDeleteAccount();
              }}
            >
              {deleting ? "Deleting..." : "Delete forever"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PublicProfileDialog
        userId={selectedFriend?.id ?? null}
        open={!!selectedFriend}
        onOpenChange={(open) => !open && setSelectedFriend(null)}
        initialName={selectedFriend?.displayName}
        initialAvatarUrl={selectedFriend?.avatarUrl}
      />

      <AvatarLightbox
        open={avatarExpanded}
        onOpenChange={setAvatarExpanded}
        imageUrl={avatarUrl || null}
        title="My Avatar"
      />
    </div>
  );
}

function ProfileField({
  label,
  value,
  editing,
  children,
}: {
  label: string;
  value: string;
  editing: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="account-muted text-xs uppercase tracking-[0.14em]">{label}</Label>
      {editing && children ? (
        children
      ) : (
        <div className="account-soft-card rounded-lg px-3 py-2 text-sm min-h-[42px] flex items-center">{value}</div>
      )}
    </div>
  );
}
