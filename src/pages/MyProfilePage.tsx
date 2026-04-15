import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CalendarDays, Camera, Pencil, Save, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
  email: string;
  avatarUrl: string | null;
  fullName: string | null;
  bio: string | null;
  phone: string | null;
  dateOfBirth: string | null;
};

export default function MyProfilePage() {
  const { profile, refreshCapsules, memberships, user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<FriendProfile | null>(null);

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

    const friendMap = new Map<string, FriendProfile>();
    for (const row of memberRows ?? []) {
      if (row.user_id === user?.id) continue;
      const displayLabel = row.user?.display_name || row.user?.full_name || row.user?.email;
      const email = row.user?.email;
      if (!displayLabel || !email) continue;
      friendMap.set(row.user_id, {
        id: row.user_id,
        displayName: displayLabel,
        email,
        avatarUrl: row.user?.avatar_url ?? null,
        fullName: row.user?.full_name ?? null,
        bio: row.user?.bio ?? null,
        phone: row.user?.phone ?? null,
        dateOfBirth: row.user?.date_of_birth ?? null,
      });
    }

    return {
      partnerName,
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

  const onUploadAvatar = async (file: File) => {
    if (!user) return;
    const ext = file.name.split(".").pop() || "jpg";
    const storagePath = `profile-images/${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from("event-images").upload(storagePath, file, {
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("event-images").getPublicUrl(storagePath);
    setAvatarUrl(data.publicUrl);
    toast.success("Profile image uploaded");
  };

  const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onUploadAvatar(file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload image");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-6xl space-y-6">
        <section className="account-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-4xl">My Profile</h1>
              <p className="account-muted mt-2">Your account identity and personal connections.</p>
            </div>
            <Button
              className={isEditing ? "account-primary-btn rounded-full" : "account-outline-btn rounded-full"}
              onClick={() => setIsEditing((prev) => !prev)}
            >
              <Pencil className="w-4 h-4 mr-1" />
              {isEditing ? "Cancel Edit" : "Edit Data"}
            </Button>
          </div>
        </section>

        <section className="grid lg:grid-cols-[0.95fr_1.05fr] gap-4">
          <article className="account-card rounded-3xl p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-36 w-36 border border-rose-200/30">
                <AvatarImage src={avatarUrl || ""} alt={displayName || "Profile"} />
                <AvatarFallback className="text-3xl">
                  {(displayName || profile?.email || "U").slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onFileChange(e)} />
              {isEditing && (
                <Button className="account-outline-btn mt-4 rounded-full" onClick={() => fileInputRef.current?.click()}>
                  <Camera className="w-4 h-4 mr-1" />
                  Upload Profile Photo
                </Button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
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

            <div className="mt-5 space-y-3">
              <div className="account-soft-card rounded-xl p-3">
                <p className="text-xs uppercase tracking-[0.16em] account-muted">Partner</p>
                <p className="mt-1">{network.partnerName}</p>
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

          <article className="account-card rounded-3xl p-6">
            <div className="grid md:grid-cols-2 gap-4">
              <ProfileField label="Full Name" value={fullName || "Not set"} editing={isEditing}>
                <Input className="account-edit-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </ProfileField>

              <ProfileField label="Display Name" value={displayName || "Not set"} editing={isEditing}>
                <Input className="account-edit-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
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

            <div className="mt-4">
              <ProfileField label="About Me" value={bio || "No bio added yet"} editing={isEditing}>
                <Textarea className="account-edit-input" value={bio} onChange={(e) => setBio(e.target.value)} rows={4} />
              </ProfileField>
            </div>

            {isEditing && (
              <div className="mt-6 flex justify-end">
                <Button
                  className="account-primary-btn rounded-full"
                  onClick={() => updateMutation.mutate()}
                  disabled={updateMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-1" />
                  {updateMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            )}
          </article>
        </section>
      </div>

      <Dialog open={!!selectedFriend} onOpenChange={(open) => !open && setSelectedFriend(null)}>
        <DialogContent className="account-card border-rose-200/20 sm:max-w-lg">
          {selectedFriend && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl">Friend Profile</DialogTitle>
              </DialogHeader>
              <div className="flex items-center gap-3">
                <Avatar className="h-16 w-16 border border-rose-200/30">
                  <AvatarImage src={selectedFriend.avatarUrl || ""} alt={selectedFriend.displayName} />
                  <AvatarFallback>
                    {selectedFriend.displayName.slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xl font-display">{selectedFriend.displayName}</p>
                  <p className="account-muted text-sm">{selectedFriend.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="account-soft-card rounded-xl p-3">
                  <p className="account-muted text-xs uppercase tracking-[0.12em]">Full Name</p>
                  <p className="mt-1 text-sm">{selectedFriend.fullName || "Not shared"}</p>
                </div>
                <div className="account-soft-card rounded-xl p-3">
                  <p className="account-muted text-xs uppercase tracking-[0.12em]">Date Of Birth</p>
                  <p className="mt-1 text-sm">{selectedFriend.dateOfBirth || "Not shared"}</p>
                </div>
                <div className="account-soft-card rounded-xl p-3 col-span-2">
                  <p className="account-muted text-xs uppercase tracking-[0.12em]">Phone</p>
                  <p className="mt-1 text-sm">{selectedFriend.phone || "Not shared"}</p>
                </div>
                <div className="account-soft-card rounded-xl p-3 col-span-2">
                  <p className="account-muted text-xs uppercase tracking-[0.12em]">About</p>
                  <p className="mt-1 text-sm">{selectedFriend.bio || "No bio yet"}</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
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
