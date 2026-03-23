import { Link, useLocation } from "react-router-dom";
import { Heart, Plus, Clock, LayoutGrid, Home } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/timeline", label: "Timeline", icon: Clock },
  { to: "/gallery", label: "Gallery", icon: LayoutGrid },
  { to: "/add", label: "Add Memory", icon: Plus },
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <nav className="sticky top-0 z-50 glass-card-strong border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2 group">
          <motion.div whileHover={{ scale: 1.2, rotate: 10 }} transition={{ type: "spring", stiffness: 400 }}>
            <Heart className="w-6 h-6 text-primary fill-primary" style={{ filter: "drop-shadow(0 0 6px hsl(340 60% 65% / 0.4))" }} />
          </motion.div>
          <span className="font-display text-xl font-semibold text-foreground hidden sm:inline">
            Our Time Capsule
          </span>
          <span className="font-script text-lg text-primary sm:hidden">OTC</span>
        </Link>
        <div className="flex items-center gap-0.5">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "relative flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all duration-300",
                pathname === to
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {pathname === to && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 bg-primary/10 rounded-full"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="hidden sm:inline relative z-10">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
