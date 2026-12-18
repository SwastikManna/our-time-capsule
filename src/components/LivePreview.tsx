import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DRAFT_MESSAGE, PREVIEW_PARAM, READY_MESSAGE } from "@/lib/themePreview";

const FRAME_WIDTH = 1440;

/**
 * Shows a real capsule page inside a frame, scaled to fit, and keeps it in step with the
 * unsaved choices in `draft`. Clicks inside are switched off so it only ever shows the page.
 */
export default function LivePreview({
  path,
  draft,
  query = "",
}: {
  /** Path of the page to show, e.g. /capsule/123/timeline */
  path: string;
  draft: Record<string, unknown> | null;
  query?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => setSize({ width: box.clientWidth, height: box.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const send = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: DRAFT_MESSAGE, draft }, window.location.origin);
  }, [draft]);

  // Send every change, and again whenever the frame says it is ready (it loads after a page switch).
  useEffect(() => {
    send();
  }, [send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if ((event.data as { type?: string } | null)?.type === READY_MESSAGE) send();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  const scale = size.width ? size.width / FRAME_WIDTH : 1;
  const frameHeight = size.height && scale ? size.height / scale : 900;
  const src = `${path}?${PREVIEW_PARAM}=1${query ? `&${query}` : ""}`;

  return (
    <div ref={boxRef} className="otc-live">
      <iframe
        key={src}
        ref={frameRef}
        src={src}
        title="Live preview"
        onLoad={send}
        style={{
          width: FRAME_WIDTH,
          height: frameHeight,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
    </div>
  );
}
