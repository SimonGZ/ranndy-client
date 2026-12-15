import { useEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import { Query } from "../lib/query";
import Filters from "./Filters";

/** Filters as a bottom sheet for narrow layouts. */
export default function FilterSheet({
  open,
  onClose,
  query,
  onQueryChange,
}: {
  open: boolean;
  onClose: () => void;
  query: Query;
  onQueryChange: (changes: Partial<Query>, debounceFetch?: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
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
            <Filters query={query} onQueryChange={onQueryChange} idPrefix="sheet" />
          </div>
          <button type="button" onClick={onClose} className="show-names">
            Show names <ArrowRight size={24} aria-hidden />
          </button>
        </div>
      )}
    </dialog>
  );
}
