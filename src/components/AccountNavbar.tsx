import { Link, useLocation } from "react-router-dom";
import { Bell, UserRound, Users, Settings, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const links = [
  { to: "/app/profile", label: "My Profile", icon: UserRound },
  { to: "/app/capsules", label: "My Capsules", icon: Users },
  { to: "/app/activity", label: "Activity", icon: Bell },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export default function AccountNavbar() {
  const { pathname } = useLocation();
  const { profile } = useAuth();

  return (
    <nav className="sticky top-0 z-50 border-b border-red-300/30 bg-[linear-gradient(135deg,hsl(352_42%_22%/.96),hsl(344_34%_18%/.9))] backdrop-blur-xl shadow-[0_12px_30px_-12px_hsl(352_70%_10%/.65)]">
      <div className="container mx-auto h-14 px-4 flex items-center justify-between">
        <Link to="/landing" className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-primary fill-primary" />
          <span className="font-display text-lg" style={{ color: "#ffe7ef" }}>Our Time Capsule</span>
          <span className="text-xs rounded-full bg-rose-100/20 px-2 py-0.5" style={{ color: "#ffd9e8" }}>OTC</span>
        </Link>
        <div className="hidden md:flex items-center gap-1">
          {links.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm flex items-center gap-1.5 transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "hover:text-white hover:bg-rose-100/10"
                )}
                style={!active ? { color: "#ffe3ee" } : undefined}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <p className="hidden sm:block text-xs max-w-[160px] truncate" style={{ color: "#ffdbe8" }}>
            {profile?.display_name || profile?.email}
          </p>
        </div>
      </div>
    </nav>
  );
}
