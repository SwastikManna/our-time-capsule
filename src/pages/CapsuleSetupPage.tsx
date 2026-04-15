import { useState } from "react";
import { Copy, Heart, Sparkles, Users } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { type Capsule, useAuth } from "@/hooks/useAuth";

export default function CapsuleSetupPage() {
  const { createCapsule, joinCapsule, signOut, profile } = useAuth();
  const [createType, setCreateType] = useState<"couple" | "group">("couple");
  const [capsuleName, setCapsuleName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [createdCapsule, setCreatedCapsule] = useState<Capsule | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);

    try {
      const capsule = await createCapsule({ name: capsuleName, type: createType });
      setCreatedCapsule(capsule);
      setCapsuleName("");
      toast.success("Capsule created. Share the invite code with your people.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not create capsule";
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsJoining(true);

    try {
      await joinCapsule(inviteCode);
      toast.success("Joined capsule");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not join capsule";
      toast.error(message);
    } finally {
      setIsJoining(false);
    }
  };

  const copyInviteCode = async () => {
    if (!createdCapsule?.invite_code) return;

    try {
      await navigator.clipboard.writeText(createdCapsule.invite_code);
      toast.success("Invite code copied");
    } catch {
      toast.error("Could not copy invite code");
    }
  };

  return (
    <div className="min-h-screen floral-bg-deep floral-vignette page-theme-bg px-4 py-10 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-5xl grid gap-6 lg:grid-cols-[1.1fr_0.9fr]"
      >
        <div className="glass-card-strong rounded-3xl p-8 sm:p-10 space-y-6">
          <div className="space-y-3">
            <Heart className="w-12 h-12 text-primary fill-primary animate-heartbeat" />
            <div>
              <h1 className="font-display text-4xl font-bold">Create Your Capsule</h1>
              <p className="text-muted-foreground mt-2 max-w-xl">
                Welcome, {profile?.display_name ?? "memory keeper"}. Choose the kind of private capsule you want, then invite the people who belong inside it.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                id: "couple" as const,
                title: "Couple Capsule",
                desc: "Made for two people sharing one private timeline.",
                icon: Heart,
              },
              {
                id: "group" as const,
                title: "Group Capsule",
                desc: "Perfect for friends, roommates, trips, or small communities.",
                icon: Users,
              },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setCreateType(option.id)}
                className={`rounded-3xl border p-5 text-left transition-all ${
                  createType === option.id
                    ? "border-primary bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]"
                    : "border-border/70 bg-background/30 hover:border-primary/40 hover:bg-background/45"
                }`}
              >
                <option.icon className="w-6 h-6 text-primary mb-4" />
                <h2 className="font-display text-2xl font-semibold">{option.title}</h2>
                <p className="text-sm text-muted-foreground mt-2">{option.desc}</p>
              </button>
            ))}
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="capsule-name">Capsule Name</Label>
              <Input
                id="capsule-name"
                value={capsuleName}
                onChange={(e) => setCapsuleName(e.target.value)}
                placeholder={createType === "couple" ? "Us, always" : "The Sunday Crew"}
                className="rounded-full h-12"
              />
            </div>
            <Button type="submit" variant="romantic" className="rounded-full h-12 px-8" disabled={isCreating}>
              <Sparkles className="w-4 h-4" />
              {isCreating ? "Creating..." : `Create ${createType === "couple" ? "Couple" : "Group"} Capsule`}
            </Button>
          </form>

          {createdCapsule && (
            <div className="rounded-3xl border border-primary/25 bg-primary/10 px-5 py-5 space-y-4">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-[0.24em] text-primary/80">Invite Code Ready</p>
                <h3 className="font-display text-2xl font-semibold text-foreground">
                  {createdCapsule.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Share this code with {createdCapsule.type === "couple" ? "your partner" : "your group"} so they can join the same capsule.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 rounded-2xl border border-border/70 bg-background/70 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground mb-1">
                    Invite Code
                  </p>
                  <p className="font-mono text-xl tracking-[0.3em] text-foreground">
                    {createdCapsule.invite_code}
                  </p>
                </div>
                <Button type="button" variant="outline" className="rounded-full h-auto px-5" onClick={() => void copyInviteCode()}>
                  <Copy className="w-4 h-4" />
                  Copy
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="glass-card-strong rounded-3xl p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-bold">Join With Invite Code</h2>
            <p className="text-muted-foreground">
              Already invited? Paste the capsule code you received and step inside.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="invite-code">Invite Code</Label>
              <Input
                id="invite-code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="AB12CD34"
                required
                className="rounded-full h-12 uppercase tracking-[0.2em]"
              />
            </div>
            <Button type="submit" variant="outline" className="rounded-full h-12 px-8" disabled={isJoining}>
              {isJoining ? "Joining..." : "Join Capsule"}
            </Button>
          </form>

          <div className="rounded-2xl border border-border/70 bg-background/35 px-4 py-4 text-sm text-muted-foreground space-y-2">
            <p>Couple capsules allow up to 2 members. Group capsules can grow beyond that.</p>
            <p>The person who creates the capsule becomes the owner and gets the invite code immediately.</p>
          </div>

          <Button variant="ghost" onClick={() => void signOut()} className="rounded-full px-0 justify-start">
            Sign out
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
