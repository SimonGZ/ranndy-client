import { Name } from "../types";

interface NameRowProps {
  name: Name;
  lockedFirst: boolean;
  lockedLast: boolean;
  lastViewed: boolean;
  onOpen: () => void;
}

export default function NameRow({
  name,
  lockedFirst,
  lockedLast,
  lastViewed,
  onOpen,
}: NameRowProps) {
  return (
    <li>
      <button
        type="button"
        className="directory-name"
        aria-haspopup="dialog"
        aria-current={lastViewed || undefined}
        onClick={onOpen}
      >
        <span className={lockedFirst ? "locked-part" : undefined}>{name.first}</span>{" "}
        <span className={lockedLast ? "locked-part" : undefined}>{name.last}</span>
      </button>
    </li>
  );
}
