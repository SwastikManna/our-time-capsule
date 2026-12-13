import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function JoinCapsulePage() {
  const { joinCapsule, setActiveCapsuleId } = useAuth();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);

  const onJoin = async () => {
    setLoading(true);
    try {
      const capsuleId = await joinCapsule(inviteCode);
      setActiveCapsuleId(capsuleId);
      toast.success("Joined capsule");
      navigate(`/capsule/${capsuleId}/home`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join capsule");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-xl">
        <section className="account-card rounded-3xl p-8 space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-4xl">Join Capsule</h1>
            <p className="account-muted">Enter an invite code to join a private memory space.</p>
          </div>
          <div className="space-y-2">
            <Label>Invite Code</Label>
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="AB12CD34"
              className="text-center tracking-[0.3em]"
            />
          </div>
          <Button className="account-primary-btn h-12 w-full rounded-full text-base" onClick={() => void onJoin()} disabled={loading}>
            <ArrowRight className="w-4 h-4 mr-2" />
            {loading ? "Joining..." : "Join and Enter"}
          </Button>
        </section>
      </div>
    </div>
  );
}
