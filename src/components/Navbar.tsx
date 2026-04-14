import { Link } from "react-router-dom";
import { Heart, Plus, Clock, LayoutGrid, Home, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import MoodSelector from "@/components/MoodSelector";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/timeline", label: "Timeline", icon: Clock },
  { to: "/gallery", label: "Gallery", icon: LayoutGrid },
  { to: "/add", label: "Add Memory", icon: Plus },
];

export default function Navbar() {
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success("Signed out");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not sign out";
      toast.error(message);
    }
  };

  return (
    <nav className="sticky top-0 z-50 navbar-themed border-b">
      <div className="container mx-auto flex items-center justify-between h-14 px-4">
        <Link to="/" className="flex items-center gap-2 group">
          <motion.div whileHover={{ scale: 1.2, rotate: 10 }} transition={{ type: "spring", stiffness: 400 }}>
            <Heart className="w-5 h-5 text-primary fill-primary" style={{ filter: "drop-shadow(0 0 6px hsl(var(--primary) / 0.5))" }} />
          </motion.div>
          <span className="font-display text-lg font-semibold text-foreground hidden sm:inline">
            Our Time Capsule
          </span>
          <span className="font-script text-base text-primary sm:hidden">OTC</span>
        </Link>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {links.map(({ to, label, icon: Icon }) => (
              <NavItem key={to} to={to} label={label} Icon={Icon} />
            ))}
            <MoodSelector />
          </div>
          <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground max-w-[180px] truncate">
            <span className="truncate">{user?.email}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void handleSignOut()} className="rounded-full gap-1.5">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </div>
    </nav>
  );
}

function NavItem({ to, label, Icon }: { to: string; label: string; Icon: React.ComponentType<{ className?: string }> }) {
  // Use useLocation via a simpler check
  const isActive = typeof window !== "undefined" && window.location.pathname === to;

  return (
    <Link
      to={to}
      className={cn(
        "relative flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all duration-300",
        isActive
          ? "bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_hsl(var(--primary)/0.9)] ring-1 ring-primary/35"
          : "text-muted-foreground hover:text-foreground hover:bg-foreground/6"
      )}
    >
      <Icon className="w-4 h-4 relative z-10" />
      <span className="hidden sm:inline relative z-10">{label}</span>
    </Link>
  );
}
