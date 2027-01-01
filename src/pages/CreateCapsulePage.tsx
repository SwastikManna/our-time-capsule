import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Heart, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function CreateCapsulePage() {
  const { createCapsule, setActiveCapsuleId } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [type, setType] = useState<"couple" | "group">("couple");
  const [loading, setLoading] = useState(false);

  const onCreate = async () => {
    setLoading(true);
    try {
      const capsule = await createCapsule({ name, type });
      setActiveCapsuleId(capsule.id);
      toast.success("Capsule created");
      navigate(`/capsule/${capsule.id}/home`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create capsule");
    } finally {
      setLoading(false);
    }
  };

  const types = [
    { value: "couple" as const, label: "Couple Capsule", hint: "A private space for two", Icon: Heart },
    { value: "group" as const, label: "Group Capsule", hint: "Family, friends, or a crew", Icon: Users },
  ];

  return (
    <div className="app-account-shell min-h-[calc(100vh-4rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-xl">
        <form
          className="account-card rounded-3xl p-8 space-y-8"
          onSubmit={(event) => {
            event.preventDefault();
            if (!loading) void onCreate();
          }}
        >
          <div className="space-y-2 text-center">
            <h1 className="font-display text-4xl">Create Capsule</h1>
            <p className="account-muted">Start a private memory space for your people.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="capsule-name">Capsule Name</Label>
            <Input
              id="capsule-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Our Memory Space"
            />
          </div>
          <div className="space-y-2">
            <Label>Capsule Type</Label>
            <div className="grid grid-cols-2 gap-3">
              {types.map(({ value, label, hint, Icon }) => {
                const selected = type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setType(value)}
                    className={`flex flex-col items-center gap-2 rounded-2xl border px-4 py-5 text-center transition-colors ${
                      selected
                        ? "border-primary bg-primary/15 shadow-[0_0_0_1px_hsl(var(--primary)/0.4)]"
                        : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <Icon className={`h-6 w-6 ${selected ? "text-primary" : "opacity-70"}`} />
                    <span className="font-semibold">{label}</span>
                    <span className="account-muted text-xs">{hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <Button type="submit" className="account-primary-btn h-12 w-full rounded-full text-base" disabled={loading}>
            <Sparkles className="w-4 h-4 mr-2" />
            {loading ? "Creating..." : "Create and Enter"}
          </Button>
        </form>
      </div>
    </div>
  );
}
