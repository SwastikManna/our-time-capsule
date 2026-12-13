import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Heart, Layers3, LogIn, Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

/**
 * "My Capsules" in the top bar. Hover (or tap) to roll down your capsules,
 * plus shortcuts to the existing Create and Join pages.
 */
export default function CapsulesMenu({
  variant,
  textColor,
}: {
  /** "site" matches the dark landing/account header, "app" the old in-capsule bar, "side" and "pill" the capsule sidebar. */
  variant: "site" | "app" | "side" | "pill";
  textColor?: string | null;
}) {
  const { memberships, activeCapsule, setActiveCapsuleId } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  const openNow = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  // A short delay lets the pointer travel from the button into the menu without it closing.
  const closeSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  const triggerStyle: CSSProperties | undefined = textColor ? { color: textColor } : undefined;
  const isSite = variant !== "app";
  const inSidebar = variant === "side" || variant === "pill";

  const itemClass = isSite
    ? "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[#fbeedd] hover:bg-white/10"
    : "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-foreground/8";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
          className={cn(
            variant === "side" && "otc-side-item",
            variant === "pill" && "otc-side-pill",
            variant === "site" && "lp-nav-btn",
            variant === "app" &&
              "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-foreground/6 transition-colors shrink-0 min-h-10"
          )}
          style={triggerStyle}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {variant === "app" && <Layers3 className="w-4 h-4" />}
          {variant === "side" && <Layers3 className="otc-side-icon" strokeWidth={1.5} />}
          {variant === "pill" && <Heart className="otc-side-heart" />}
          <span className={cn(variant === "app" && "hidden sm:inline", variant === "pill" && "otc-side-pill-name")}>
            {variant === "pill" ? (activeCapsule?.name ?? "My Capsules") : "My Capsules"}
          </span>
          {variant !== "side" && (
            <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={inSidebar ? "center" : "start"}
        side={variant === "side" ? "right" : variant === "pill" ? "top" : "bottom"}
        sideOffset={6}
        onMouseEnter={openNow}
        onMouseLeave={closeSoon}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className={cn(
          "w-64 p-2",
          isSite && "border-white/15 bg-[rgba(14,8,28,0.94)] text-[#fbeedd] backdrop-blur-md"
        )}
      >
        <p className="px-3 pb-1 pt-1 text-[11px] uppercase tracking-[0.18em] opacity-60">Your capsules</p>
        <div className="max-h-64 overflow-y-auto">
          {memberships.length === 0 && <p className="px-3 py-2 text-sm opacity-70">No capsules yet.</p>}
          {memberships.map((membership) => {
            const isActive = membership.capsule_id === activeCapsule?.id;
            return (
              <button
                key={membership.capsule_id}
                type="button"
                className={cn(itemClass, isActive && "bg-primary/15")}
                onClick={() => {
                  setActiveCapsuleId(membership.capsule_id);
                  navigate(`/capsule/${membership.capsule_id}/home`);
                  setOpen(false);
                }}
              >
                <span className="min-w-0 flex-1 truncate">{membership.capsule.name}</span>
                <span className="text-[10px] uppercase tracking-[0.18em] opacity-60">{membership.capsule.type}</span>
              </button>
            );
          })}
        </div>
        <div className={cn("my-2 h-px", isSite ? "bg-white/15" : "bg-border")} />
        <Link to="/app/capsules/new" className={itemClass} onClick={() => setOpen(false)}>
          <Plus className="h-4 w-4" /> Create Capsule
        </Link>
        <Link to="/app/capsules/join" className={itemClass} onClick={() => setOpen(false)}>
          <LogIn className="h-4 w-4" /> Join with Code
        </Link>
      </PopoverContent>
    </Popover>
  );
}
