import { useLayoutEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import Filters, { type FiltersProps } from "./Filters";

/** Filters as a bottom sheet for narrow layouts. */
export default function FilterSheet({
  open,
  onClose,
  status,
  onRetry,
  ...filters
}: Omit<FiltersProps, "idPrefix"> & {
  open: boolean;
  onClose: () => void;
  status: "loading" | "ready" | "error";
  onRetry: () => void;
}) {
  const loading = status === "loading";
  const failed = status === "error";
  const empty = !!filters.noMatch;
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="sheet-layout">
          <header className="drawer-heading">
            <h2 id="sheet-title">Filters</h2>
            <button type="button" onClick={onClose} aria-label="Close filters">
              <X size={20} aria-hidden />
            </button>
          </header>
          <div className="sheet-scroll">
            <Filters {...filters} idPrefix="sheet" />
          </div>
          <button type="button" onClick={failed ? onRetry : onClose} className="show-names"
            disabled={loading || empty} aria-live="polite">
            {loading ? "Checking names…" : failed ? "Couldn’t load names · Retry" : empty ? "No matching names" :
              <>Show names <ArrowRight size={24} aria-hidden /></>}
          </button>
        </div>
      )}
    </dialog>
  );
}
