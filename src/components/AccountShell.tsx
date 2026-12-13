import type { ReactNode } from "react";
import "@/pages/PublicLandingPage.css";
import "./AccountShell.css";

/** Wraps the signed-in account pages in the same starry sunset backdrop as the landing page. */
export default function AccountShell({ children }: { children: ReactNode }) {
  return (
    <div className="otc-app-shell">
      <div className="otc-app-backdrop" aria-hidden="true">
        <div className="lp-bg" />
        <div className="lp-stars" />
        <div className="lp-shoot" />
        <div className="lp-shade" />
      </div>
      {children}
    </div>
  );
}
