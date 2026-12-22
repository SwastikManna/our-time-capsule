import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { PenLine } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCustomPageImage } from "@/hooks/useCustomPageImage";
import { useMood } from "@/hooks/useMood";
import {
  GROUP_PRESET_THEME_BACKGROUNDS,
  PRESET_THEME_BACKGROUNDS,
} from "@/lib/presetThemeBackgrounds";
import groupHeroBg from "@/assets/group-hero.jpg";
import "./MemoryFormShell.css";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Sunset backdrop + heading shared by the Add and Edit memory pages. */
export default function MemoryFormShell({ title, subtitle, children }: Props) {
  const { activeCapsule } = useAuth();
  const { mood } = useMood();
  const customImage = useCustomPageImage("add");
  const isGroup = activeCapsule?.type === "group";
  const bg =
    customImage ??
    (mood !== "custom"
      ? isGroup
        ? GROUP_PRESET_THEME_BACKGROUNDS[mood]
        : PRESET_THEME_BACKGROUNDS[mood]
      : undefined) ??
    (isGroup ? groupHeroBg : "/capsule-hero.jpg");

  return (
    <div className="otc-mf">
      <img src={bg} alt="" className="otc-mf-bg" />
      <div className="otc-mf-shade" aria-hidden="true" />
      <div className="otc-mf-inner">
        <motion.header
          className="otc-mf-head"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="otc-mf-pen" aria-hidden="true">
            <PenLine strokeWidth={1.5} />
          </span>
          <h1>{title}</h1>
          <p>
            <i aria-hidden="true" />
            <span>{subtitle}</span>
            <i aria-hidden="true" />
          </p>
        </motion.header>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
