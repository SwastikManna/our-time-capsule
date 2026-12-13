import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, LogOut, Shield, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { removeAccountFiles } from "@/lib/storageCleanup";

export default function AccountSettingsPage() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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
      // Remove the files first: once the account is gone there is no way to find them.
      if (user) await removeAccountFiles(user.id);
      const { error } = await supabase.rpc("delete_current_user_account");
      if (error) throw error;
      toast.success("Account deleted permanently");
      await signOut();
      navigate("/auth");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete account");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-5xl space-y-4">
        <section className="account-card rounded-3xl p-6">
          <h1 className="font-display text-4xl">Account Settings</h1>
          <p className="account-muted mt-2">
            Manage your profile access and permanent account actions from here.
          </p>
        </section>

        <section className="grid md:grid-cols-2 gap-4">
          <article className="account-card rounded-2xl p-5">
            <UserRound className="w-5 h-5 text-primary mb-2" />
            <h2 className="font-display text-2xl">Profile Settings</h2>
            <p className="text-sm account-muted mt-1">
              Open your profile page to edit personal information and your photo.
            </p>
            <Button className="account-primary-btn mt-4 rounded-full" onClick={() => navigate("/app/profile")}>
              Open Profile
            </Button>
          </article>

          <article className="account-card rounded-2xl p-5">
            <Shield className="w-5 h-5 text-primary mb-2" />
            <h2 className="font-display text-2xl">Sign Out</h2>
            <p className="text-sm account-muted mt-1">
              End this session safely.
            </p>
            <Button className="account-outline-btn mt-4 rounded-full" onClick={() => void onSignOut()} disabled={signingOut}>
              <LogOut className="w-4 h-4 mr-1" />
              {signingOut ? "Signing out..." : "Sign Out"}
            </Button>
          </article>
        </section>

        <section className="account-card rounded-2xl p-5 border-red-400/35">
          <div className="flex items-center gap-2 text-red-200">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="font-display text-2xl">Danger Zone</h2>
          </div>
          <p className="text-sm account-muted mt-2">
            This will permanently delete your account and all associated data. This action cannot be undone.
          </p>
          <div className="mt-4 max-w-sm space-y-2">
            <p className="text-xs account-muted">Type <span className="font-semibold text-rose-100">DELETE</span> to confirm.</p>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="bg-background/60"
            />
          </div>
          <Button
            className="mt-4 rounded-full bg-red-600 hover:bg-red-600/90 text-white"
            onClick={() => void onDeleteAccount()}
            disabled={deleting}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            {deleting ? "Deleting..." : "Delete Account Forever"}
          </Button>
        </section>
      </div>
    </div>
  );
}
