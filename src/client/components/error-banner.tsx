import { useEffect } from "preact/hooks";
import { X } from "lucide-preact";
import { useMission } from "../context";

export function ErrorBanner() {
  const { error, setError } = useMission();

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(t);
  }, [error, setError]);

  if (!error) return null;
  return (
    <div class="error-banner" role="alert">
      <span>{error}</span>
      <button class="icon-btn" onClick={() => setError(null)} aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}
