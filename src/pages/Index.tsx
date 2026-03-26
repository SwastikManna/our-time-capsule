import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Clock, LayoutGrid, Plus, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEvents } from "@/hooks/useEvents";
import MemoryHighlights from "@/components/MemoryHighlights";
import EventDetailModal from "@/components/EventDetailModal";
import type { Event } from "@/hooks/useEvents";
import heroBg from "@/assets/hero-bg.jpg";

const quotes = [
  "Every love story is beautiful, but ours is my favorite.",
  "In all the world, there is no heart for me like yours.",
  "You are my today and all of my tomorrows.",
  "I have found the one whom my soul loves.",
  "Together is a wonderful place to be.",
];

export default function Index() {
  const { data: events } = useEvents();
  const navigate = useNavigate();
  const count = events?.length ?? 0;
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [entered, setEntered] = useState(false);

  const quote = useMemo(() => quotes[Math.floor(Math.random() * quotes.length)], []);

  // Hero / landing view
  if (!entered) {
    return (
      <div className="relative min-h-[calc(100vh-3.5rem)] flex items-center justify-center overflow-hidden">
        {/* Background image */}
        <img
          src={heroBg}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          width={1920}
          height={1080}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-foreground/50 to-foreground/30" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-center px-6 max-w-2xl space-y-8"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          >
            <Heart
              className="w-16 h-16 text-primary fill-primary mx-auto animate-heartbeat"
              style={{ filter: "drop-shadow(0 0 20px hsl(340 60% 65% / 0.5))" }}
            />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="font-display text-5xl sm:text-7xl font-bold text-primary-foreground leading-tight drop-shadow-lg"
          >
            Our Time Capsule
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="font-script text-xl sm:text-2xl text-primary-foreground/90 drop-shadow-md"
          >
            "{quote}"
          </motion.p>

          {count > 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-sm text-primary-foreground/70 flex items-center justify-center gap-1.5 drop-shadow"
            >
              <Sparkles className="w-4 h-4 text-warm-gold" />
              {count} {count === 1 ? "memory" : "memories"} waiting inside
            </motion.p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            <Button
              variant="romantic"
              size="lg"
              onClick={() => setEntered(true)}
              className="text-lg px-10 py-6 gap-2"
            >
              Enter Our Memories <ArrowRight className="w-5 h-5" />
            </Button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // Inner home view
  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-12 relative overflow-hidden">
      {/* Decorative gradient orbs */}
      <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-primary/10 blur-[100px] animate-float-gentle pointer-events-none" />
      <div className="absolute bottom-20 right-10 w-64 h-64 rounded-full bg-lavender/20 blur-[80px] animate-float pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="container mx-auto max-w-4xl space-y-12 relative z-10"
      >
        {/* Welcome section */}
        <div className="text-center space-y-4">
          <Heart className="w-10 h-10 text-primary fill-primary mx-auto animate-heartbeat" style={{ filter: "drop-shadow(0 0 12px hsl(340 60% 65% / 0.4))" }} />
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-gradient-romantic">
            Welcome Back
          </h1>
          <p className="font-script text-xl text-primary">
            "{quote}"
          </p>
          <p className="text-muted-foreground max-w-md mx-auto">
            Your memories are safe here. Explore, add, and relive your beautiful moments together.
          </p>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { to: "/add", icon: Plus, label: "Add Memory", desc: "Capture a new moment", variant: "romantic" as const },
            { to: "/timeline", icon: Clock, label: "Timeline", desc: "Journey through time", variant: "outline" as const },
            { to: "/gallery", icon: LayoutGrid, label: "Gallery", desc: "Browse all memories", variant: "outline" as const },
          ].map((item, i) => (
            <motion.div
              key={item.to}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
            >
              <Link to={item.to}>
                <div className="glass-card-strong rounded-2xl p-6 text-center space-y-3 glow-hover cursor-pointer h-full">
                  <item.icon className="w-8 h-8 text-primary mx-auto" />
                  <h3 className="font-display text-lg font-semibold">{item.label}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Memory highlights */}
        {events && events.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <MemoryHighlights
              events={events}
              onEventClick={(event) => setSelectedEvent(event)}
            />
          </motion.div>
        )}
      </motion.div>

      <AnimatePresence>
        {selectedEvent && (
          <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
