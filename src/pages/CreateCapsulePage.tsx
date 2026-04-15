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

  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-3xl">
        <section className="account-card rounded-3xl p-6 space-y-4">
          <h1 className="font-display text-4xl">Create Capsule</h1>
          <p className="account-muted">Start a private memory space for your people.</p>
          <div className="space-y-2">
            <Label>Capsule Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Our Memory Space" />
          </div>
          <div className="flex gap-2">
            <Button type="button" className={type === "couple" ? "account-primary-btn rounded-full" : "account-outline-btn rounded-full"} onClick={() => setType("couple")}>
              <Heart className="w-4 h-4 mr-1" />
              Couple Capsule
            </Button>
            <Button type="button" className={type === "group" ? "account-primary-btn rounded-full" : "account-outline-btn rounded-full"} onClick={() => setType("group")}>
              <Users className="w-4 h-4 mr-1" />
              Group Capsule
            </Button>
          </div>
          <div className="flex gap-2">
            <Button className="account-primary-btn rounded-full" onClick={() => void onCreate()} disabled={loading}>
              <Sparkles className="w-4 h-4 mr-1" />
              {loading ? "Creating..." : "Create and Enter"}
            </Button>
            <Button className="account-outline-btn rounded-full" onClick={() => navigate("/app/capsules")}>
              Back
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
