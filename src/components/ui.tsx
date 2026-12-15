import { ReactNode, useId } from "react";
import { Lock, X } from "lucide-react";

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface RadioGroupProps<T extends string> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

/**
 * Native radio buttons styled as buttons. The browser provides one tab stop
 * per group and arrow-key selection.
 */
function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  itemClass,
}: RadioGroupProps<T> & {
  className: string;
  itemClass: (selected: boolean) => string;
}) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <label key={o.value} className="relative flex cursor-pointer">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span
              className={`w-full text-center font-medium transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-accent ${itemClass(selected)}`}
            >
              {o.label}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** A row of mutually exclusive options. */
export function Segmented<T extends string>(props: RadioGroupProps<T>) {
  return (
    <RadioGroup
      {...props}
      className="segments"
      itemClass={(selected) => selected ? "bg-ink text-paper" : "hover:bg-accent-soft"}
    />
  );
}

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  const cls =
    "text-sm font-semibold";
  return htmlFor ? (
    <label htmlFor={htmlFor} className={cls}>
      {children}
    </label>
  ) : (
    <span className={cls}>{children}</span>
  );
}

export function LockChip({
  name,
  onUnlock,
}: {
  name: string;
  onUnlock: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-none bg-mark py-0.5 pr-0.5 pl-2 text-[0.78rem] font-medium text-mark-ink">
      <Lock size={12} aria-hidden="true" />
      {name}
      <button
        type="button"
        onClick={onUnlock}
        aria-label={`Unlock ${name}`}
        className="rounded-none p-2 text-base leading-none hover:bg-black/10"
      >
        <X size={13} aria-hidden="true" />
      </button>
    </span>
  );
}

export const filterFieldClass =
  "border border-ink bg-surface text-ink";

export const inputClass =
  `${filterFieldClass} w-full px-2.5 py-1.5 text-base placeholder:text-muted focus:outline-2 focus:outline-accent disabled:cursor-not-allowed disabled:bg-sunk disabled:text-muted`;

export const searchInputClass =
  "w-full border-b border-ink bg-surface p-1 text-base text-ink placeholder:text-muted focus:outline-2 focus:outline-accent disabled:cursor-not-allowed disabled:bg-sunk disabled:text-muted";
