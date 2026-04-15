import { useState } from "react";
import { Eye, EyeOff, Heart, LockKeyhole, Mail, UserPlus } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLabel = mode === "sign-in" ? "Sign In" : "Create Account";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "sign-up" && password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "sign-in") {
        await signIn(email.trim(), password);
        toast.success("Welcome back");
      } else {
        await signUp(email.trim(), password);
        toast.success("Account created. If email confirmation is enabled, verify your inbox before signing in.");
        setMode("sign-in");
      }
    } catch (error) {
      let message = error instanceof Error ? error.message : "Authentication failed";
      if (
        mode === "sign-in" &&
        error instanceof Error &&
        error.message.toLowerCase().includes("invalid login credentials")
      ) {
        message = "No account found for that email/password yet. Please sign up first, then log in.";
      }
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen floral-bg-deep floral-vignette flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md glass-card-strong rounded-3xl p-8 space-y-6"
      >
        <div className="text-center space-y-3">
          <Heart className="w-12 h-12 text-primary fill-primary mx-auto animate-heartbeat" />
          <div>
            <h1 className="font-display text-3xl font-bold text-gradient-romantic">
              Our Time Capsule
            </h1>
            <p className="font-script text-lg text-muted-foreground">
              Create a private capsule for your people
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-full bg-background/60 p-1">
          <Button
            type="button"
            variant={mode === "sign-in" ? "romantic" : "ghost"}
            className="rounded-full"
            onClick={() => setMode("sign-in")}
          >
            Sign In
          </Button>
          <Button
            type="button"
            variant={mode === "sign-up" ? "romantic" : "ghost"}
            className="rounded-full"
            onClick={() => setMode("sign-up")}
          >
            Sign Up
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="rounded-full h-12 pl-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <LockKeyhole className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
                className="rounded-full h-12 pl-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === "sign-up" && (
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <div className="relative">
                <UserPlus className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  minLength={6}
                  required
                  className="rounded-full h-12 pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <Button type="submit" variant="romantic" className="w-full rounded-full h-12" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : submitLabel}
          </Button>
        </form>

        <p className="text-xs text-center text-muted-foreground">
          Sign in, then create your own capsule or join one with an invite code.
        </p>
      </motion.div>
    </div>
  );
}
