import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Takes the person back to the page they were on before (home, timeline...), so adding or editing a memory
 * leaves them where they started. If this page was opened directly (no earlier page), it goes to `fallback`.
 */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  return useCallback(() => {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (index > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [navigate, fallback]);
}
