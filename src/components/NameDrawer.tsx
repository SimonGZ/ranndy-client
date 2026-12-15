import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Lock, LockOpen, X } from "lucide-react";
import { NamePair } from "../types";
import PopularityChart from "./PopularityChart";
import SurnameBars from "./SurnameBars";

interface NameDrawerProps {
  namePair: NamePair | null;
  onClose: () => void;
  onCopy: (name: string) => Promise<void>;
  onLockFirst: () => void;
  onLockLast: () => void;
  isFirstNameLocked: boolean;
  isLastNameLocked: boolean;
  birthYear: number;
}

const searchUrl = (kind: "first name" | "surname", name: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`${kind} meaning ${name}`)}`;

function CopyNameButton({ onCopy }: { onCopy: () => Promise<void> }) {
  const [status, setStatus] = useState<"idle" | "pending" | "copied" | "error">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    if (status === "pending") return;
    setStatus("pending");
    try {
      await onCopy();
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        aria-disabled={status === "pending"}
        className="bg-ink text-paper"
      >
        {status === "copied" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        {status === "copied" ? "Copied" : "Copy name"}
      </button>
      <span role="status" className="sr-only">
        {status === "copied" && "Name copied."}
      </span>
      {status === "error" && (
        <p role="alert" className="order-last col-span-full border-t border-ink p-2 text-sm text-danger">
          Couldn’t copy. Select the name and copy it instead.
        </p>
      )}
    </>
  );
}

export default function NameDrawer({
  namePair,
  onClose,
  onCopy,
  onLockFirst,
  onLockLast,
  isFirstNameLocked,
  isLastNameLocked,
  birthYear,
}: NameDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = !!namePair;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const first = namePair?.[0];
  const last = namePair?.[1];

  const FirstLock = isFirstNameLocked ? LockOpen : Lock;
  const LastLock = isLastNameLocked ? LockOpen : Lock;

  return (
    <dialog
      ref={ref}
      className="panel"
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // click on the backdrop
      }}
    >
      {first && last && (
        <div className="name-details">
          <header className="drawer-heading">
            <h2 id="drawer-title">{first.name} {last.name}</h2>
            <button type="button" onClick={onClose} aria-label="Close details">
              <X size={22} aria-hidden />
            </button>
          </header>

          <div className="detail-actions">
            <CopyNameButton
              key={`${first.id}-${last.id}`}
              onCopy={() => onCopy(`${first.name} ${last.name}`)}
            />
            <button type="button" onClick={onLockFirst} aria-pressed={isFirstNameLocked}>
              <FirstLock size={15} aria-hidden />
              {isFirstNameLocked ? "Unlock first" : "Lock first"}
            </button>
            <button type="button" onClick={onLockLast} aria-pressed={isLastNameLocked}>
              <LastLock size={15} aria-hidden />
              {isLastNameLocked ? "Unlock last" : "Lock last"}
            </button>
          </div>

          <PopularityChart
            firstName={first.name}
            gender={first.gender === "M" ? "male" : "female"}
            rank={first.rank}
            birthYear={birthYear}
          />

          <section className="grid gap-2">
            <div className="detail-heading">
              <h3>{last.name}</h3>
              {last.rank > 0 && <span>Surname #{last.rank.toLocaleString()}</span>}
            </div>
            <p>Race and ethnicity by surname</p>
            <SurnameBars details={last} />
          </section>

          <footer className="detail-links">
            <a
              href={searchUrl("first name", first.name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} aria-hidden />
              Meaning of {first.name}
            </a>
            <a
              href={searchUrl("surname", last.name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} aria-hidden />
              Origin of {last.name}
            </a>
          </footer>
        </div>
      )}
    </dialog>
  );
}
