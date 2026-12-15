import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Lock } from "lucide-react";
import {
  DEFAULT_QUERY,
  Frequency,
  Gender,
  MAX_RACE_PERCENT,
  MIN_RACE_PERCENT,
  Query,
  RACES,
  Rank,
  isLock,
  lockedName,
  raceLabel,
  toSearch,
} from "../lib/query";
import BirthYearField from "./BirthYearField";
import { FieldLabel, Segmented, searchInputClass } from "./ui";

export interface FiltersProps {
  storyYear: number;
  setStoryYear: (year: number) => void;
  noMatch: { first: boolean; last: boolean } | null;
  onUnlock: (field: "fstartswith" | "sstartswith") => void;
  query: Query;
  onQueryChange: (changes: Partial<Query>, debounceFetch?: boolean) => void;
  /** Prefix for element ids, so the sidebar and the sheet can coexist. */
  idPrefix: string;
}

/** The app debounces fetching so edits survive closing the filter sheet. */
function StartsWith({
  id,
  value,
  onChange,
  placeholder,
  kind,
  missing,
  onUnlock,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  missing?: boolean;
  onUnlock: () => void;
  kind: "first names" | "surnames";
}) {
  const locked = lockedName(value);
  const [text, setText] = useState(locked ? "" : value);
  const input = useRef<HTMLInputElement>(null);
  const focusAfterUnlock = useRef(false);

  useLayoutEffect(() => {
    if (isLock(value)) return;
    setText((t) => (t.trim() === value ? t : value));
    if (focusAfterUnlock.current) {
      focusAfterUnlock.current = false;
      input.current?.focus();
    }
  }, [value]);

  return (
    <>
      {locked ? (
        <button
          id={id}
          type="button"
          className="flex min-h-11 items-center justify-between gap-2 border-b border-ink bg-sunk px-2 text-left font-medium hover:bg-accent-soft"
          aria-label={`Unlock ${locked}`}
          title={`Unlock ${locked}`}
          onClick={() => {
            focusAfterUnlock.current = true;
            onUnlock();
          }}
        >
          <span className="truncate">{locked}</span>
          <Lock size={16} className="shrink-0" aria-hidden />
        </button>
      ) : (
        <input
          ref={input}
          id={id}
          type="search"
          className={`${searchInputClass} min-h-11`}
          placeholder={placeholder}
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const next = e.target.value.trim();
            if (next !== value) onChange(next);
          }}
        />
      )}
      {missing && value && (
        <p className="text-sm text-danger" role="status">
          {locked ? `“${locked}” doesn’t match these filters.` : `No ${kind} start with “${value}” under these filters.`}
        </p>
      )}
    </>
  );
}

const Section = ({ title }: { title: string }) => (
  <h3 className="filter-heading">
    {title}
  </h3>
);

const Group = ({ children }: { children: React.ReactNode }) => (
  <div className="filter-group">{children}</div>
);

function FilterFooter({ onReset, atDefaults }: { onReset: () => void; atDefaults: boolean }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  return (
    <footer className="filter-footer">
      <button type="button" onClick={() => void copyLink()}>
        <Link size={16} aria-hidden />
        <span aria-live="polite">{status === "copied" ? "Link copied" : "Copy filter link"}</span>
      </button>
      <button type="button" disabled={atDefaults} onClick={onReset}>Reset to defaults</button>
      {status === "error" && <p role="alert">Copy the link from the address bar.</p>}
    </footer>
  );
}

export default function Filters({ query, onQueryChange, idPrefix, storyYear, setStoryYear, noMatch, onUnlock }: FiltersProps) {
  const id = (s: string) => `${idPrefix}-${s}`;
  const raceOptions = [
    { value: "any", label: "Any" },
    ...RACES.map((r) => ({ value: r.value as string, label: r.label })),
  ];

  return (
    <div className="filter-fields">
      <Section title="First name" />
      <Group>
        <FieldLabel>Gender</FieldLabel>
        <Segmented<Gender>
          label="Gender"
          value={query.gender}
          onChange={(gender) => onQueryChange({ gender })}
          options={[
            { value: "any", label: "Any" },
            { value: "female", label: "Female" },
            { value: "male", label: "Male" },
          ]}
        />
      </Group>
      <Group>
        <FieldLabel>Popularity</FieldLabel>
        <Segmented<Rank>
          label="First name popularity"
          value={query.rank}
          onChange={(rank) => onQueryChange({ rank })}
          options={[
            { value: "any", label: "Any" },
            { value: "high", label: "Common" },
            { value: "low", label: "Rare" },
          ]}
        />
      </Group>
      <Group>
        <FieldLabel htmlFor={id("year")}>Born in</FieldLabel>
        <BirthYearField
          id={id("year")}
          year={query.year}
          storyYear={storyYear}
          setStoryYear={setStoryYear}
          onChange={(year) => onQueryChange({ year }, true)}
        />
      </Group>
      <div className="prefix-field">
        <FieldLabel htmlFor={id("fs")}>Starts with</FieldLabel>
        <StartsWith
          id={id("fs")}
          value={query.fstartswith}
          onChange={(fstartswith) => onQueryChange({ fstartswith }, true)}
          placeholder="e.g. Jo"
          kind="first names"
          missing={noMatch?.first}
          onUnlock={() => onUnlock("fstartswith")}
        />
      </div>

      <Section title="Surname" />
      <Group>
        <FieldLabel>Frequency</FieldLabel>
        <Segmented<Frequency>
          label="Surname frequency"
          value={query.frequency}
          onChange={(frequency) => onQueryChange({ frequency })}
          options={[
            { value: "any", label: "Any" },
            { value: "high", label: "Common" },
            { value: "medium", label: "Medium" },
            { value: "low", label: "Rare" },
          ]}
        />
      </Group>
      <Group>
        <label className="flex items-center justify-between gap-2 text-sm font-semibold">
          Surname demographics
          <select
            value={query.race}
            className="border-b border-ink bg-surface px-2 py-1.5 text-base font-normal"
            onChange={(event) => onQueryChange({ race: event.target.value })}
          >
            {raceOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {query.race !== "any" && (
          <div className="grid gap-1 pt-1">
            <div className="flex justify-between gap-2 text-[0.82rem] text-muted">
              <label htmlFor={id("pct")}>More than</label>
              <output htmlFor={id("pct")} className="font-semibold text-ink tabular-nums">
                {query.racePercent}% {raceLabel(query.race)}
              </output>
            </div>
            <input
              id={id("pct")}
              type="range"
              min={MIN_RACE_PERCENT}
              max={MAX_RACE_PERCENT}
              value={query.racePercent}
              onChange={(e) =>
                onQueryChange({ racePercent: parseInt(e.target.value, 10) }, true)
              }
              className="w-full"
            />
          </div>
        )}
      </Group>
      <div className="prefix-field">
        <FieldLabel htmlFor={id("ss")}>Starts with</FieldLabel>
        <StartsWith
          id={id("ss")}
          value={query.sstartswith}
          onChange={(sstartswith) => onQueryChange({ sstartswith }, true)}
          placeholder="e.g. Mac"
          kind="surnames"
          missing={noMatch?.last}
          onUnlock={() => onUnlock("sstartswith")}
        />
      </div>
      <FilterFooter atDefaults={!toSearch(query)} onReset={() => onQueryChange(DEFAULT_QUERY)} />
    </div>
  );
}
