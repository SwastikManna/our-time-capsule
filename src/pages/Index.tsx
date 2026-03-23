import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Clock, LayoutGrid, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEvents } from "@/hooks/useEvents";

export default function Index() {
  const { data: events } = useEvents();
  const count = events?.length ?? 0;
  const latestImages = events?.flatMap((e) => e.images).slice(-4) ?? [];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-16 relative overflow-hidden">
      {/* Decorative gradient orbs */}
      <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-primary/10 blur-[100px] animate-float-gentle" />
      <div className="absolute bottom-20 right-10 w-64 h-64 rounded-full bg-lavender/20 blur-[80px] animate-float" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-peach/10 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="text-center max-w-2xl space-y-8 relative z-10"
      >
        {/* Animated heart */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        >
          <Heart className="w-16 h-16 text-primary fill-primary mx-auto animate-heartbeat drop-shadow-lg" style={{ filter: "drop-shadow(0 0 12px hsl(340 60% 65% / 0.4))" }} />
        </motion.div>

        <div className="space-y-3">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="font-display text-4xl sm:text-6xl font-bold text-gradient-romantic leading-tight"
          >
            Our Time Capsule
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="font-script text-2xl sm:text-3xl text-primary"
          >
            Forever yours, forever ours
          </motion.p>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-muted-foreground text-lg leading-relaxed max-w-lg mx-auto"
        >
          A place to keep our most precious memories together.
          Every moment, every smile, every adventure — saved forever.
        </motion.p>

        {/* Latest images preview */}
        {latestImages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
            className="flex justify-center -space-x-3"
          >
            {latestImages.map((img, i) => (
              <motion.img
                key={img.id}
                src={img.url}
                alt=""
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + i * 0.1 }}
                className="w-14 h-14 rounded-full object-cover border-3 border-background shadow-card"
                style={{ border: "3px solid hsl(var(--background))" }}
              />
            ))}
          </motion.div>
        )}

        {count > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="text-sm text-muted-foreground flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-warm-gold" />
            <span className="font-semibold text-primary">{count}</span> {count === 1 ? "memory" : "memories"} saved
            <span className="font-script text-primary">♡</span>
          </motion.p>
        )}

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="flex flex-wrap justify-center gap-3"
        >
          <Button asChild variant="romantic" size="lg">
            <Link to="/add">
              <Plus className="w-4 h-4" /> Add Memory
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="glow-hover">
            <Link to="/timeline">
              <Clock className="w-4 h-4" /> Timeline
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="glow-hover">
            <Link to="/gallery">
              <LayoutGrid className="w-4 h-4" /> Gallery
            </Link>
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
