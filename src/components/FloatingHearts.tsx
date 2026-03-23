import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

interface FloatingHeart {
  id: number;
  x: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
}

export default function FloatingHearts() {
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  useEffect(() => {
    const generated: FloatingHeart[] = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: 8 + Math.random() * 16,
      delay: Math.random() * 15,
      duration: 15 + Math.random() * 20,
      opacity: 0.06 + Math.random() * 0.12,
    }));
    setHearts(generated);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {hearts.map((h) => (
        <div
          key={h.id}
          className="absolute bottom-0"
          style={{
            left: `${h.x}%`,
            animation: `drift-up ${h.duration}s linear ${h.delay}s infinite`,
            opacity: h.opacity,
          }}
        >
          <Heart
            style={{ width: h.size, height: h.size }}
            className="text-primary fill-primary"
          />
        </div>
      ))}
    </div>
  );
}
