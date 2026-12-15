import { useSyncExternalStore } from "react";

/**
 * Live preview support. The Customize page shows the real capsule pages inside a frame and sends
 * its unsaved choices to that frame. Inside the frame those choices overlay the saved capsule,
 * so every page, header and colour reacts exactly as it will once saved.
 */

export const PREVIEW_PARAM = "otcPreview";
export const DRAFT_MESSAGE = "otc-theme-draft";
export const READY_MESSAGE = "otc-preview-ready";

export function isPreviewFrame(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      window.self !== window.top &&
      new URLSearchParams(window.location.search).has(PREVIEW_PARAM)
    );
  } catch {
    return false;
  }
}

type Draft = Record<string, unknown> | null;

let draft: Draft = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useThemeDraft(): Draft {
  return useSyncExternalStore(subscribe, () => draft, () => null);
}

/** Called once at start-up. Inside a preview frame it listens for drafts from the Customize page. */
export function installThemePreviewListener() {
  if (!isPreviewFrame()) return;
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data as { type?: string; draft?: Draft } | null;
    if (data?.type !== DRAFT_MESSAGE) return;
    draft = data.draft ?? null;
    listeners.forEach((listener) => listener());
  });
  window.parent.postMessage({ type: READY_MESSAGE }, window.location.origin);
}
