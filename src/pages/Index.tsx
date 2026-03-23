import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Clock, LayoutGrid, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEvents } from "@/hooks/useEvents";

export default function Index() {
  const { data: events } = useEvents();
  const count = events?.length ?? 0;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-xl space-y-8"
      >
        <div className="relative inline-block">
          <Heart className="w-16 h-16 text-primary fill-primary animate-float mx-auto" />
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold text-gradient-romantic leading-tight">
          Our Time Capsule
        </h1>

        <p className="text-muted-foreground text-lg leading-relaxed">
          A place to keep our most precious memories together.
          Every moment, every smile, every adventure — saved forever.
        </p>

        {count > 0 && (
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-primary">{count}</span> {count === 1 ? "memory" : "memories"} saved so far ♡
          </p>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="romantic" size="lg">
            <Link to="/add">
              <Plus className="w-4 h-4" /> Add Memory
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/timeline">
              <Clock className="w-4 h-4" /> Timeline
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/gallery">
              <LayoutGrid className="w-4 h-4" /> Gallery
            </Link>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
