import { ReactNode, useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { MAX_YEAR, MIN_YEAR } from "../lib/query";
import { filterFieldClass, inputClass } from "./ui";

const RANGE_MSG = `Ranndy has names from ${MIN_YEAR} to ${MAX_YEAR}.`;
const inRange = (y: number) => y >= MIN_YEAR && y <= MAX_YEAR;
const digits = (s: string) => s.replace(/\D/g, "");
const ageInStory = (birthYear: number, storyYear: number) =>
  birthYear && storyYear >= birthYear ? String(storyYear - birthYear) : "";

/**
 * Birth year, typed directly or worked out from an age and the year the
 * story is set. The query only stores `year` (0 = any year).
 */
export default function BirthYearField({
  id,
  year,
  storyYear,
  setStoryYear,
  onChange,
}: {
  id: string;
  year: number;
  storyYear: number;
  setStoryYear: (year: number) => void;
  onChange: (year: number) => void;
}) {
  const [yearText, setYearText] = useState(year ? String(year) : "");
  const [storyText, setStoryText] = useState(String(storyYear));
  const [ageText, setAgeText] = useState(() => ageInStory(year, storyYear));
  const [message, setMessage] = useState<{ text: ReactNode; error?: boolean } | null>(null);

  const applied = year ? String(year) : "any year";

  // Follow changes made elsewhere (URL, back/forward, the other filter panel).
  useEffect(() => {
    const shown = parseInt(yearText, 10) || 0;
    if (shown !== year) {
      setYearText(year ? String(year) : "");
      setAgeText(ageInStory(year, storyYear));
      setMessage(null);
    }
    // Only react to the year prop; local edits are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const commit = (y: number) => {
    onChange(y);
    setYearText(y ? String(y) : "");
  };

  const onYearInput = (raw: string) => {
    const v = digits(raw).slice(0, 4);
    setYearText(v);
    setMessage(null);
    if (v === "") {
      setAgeText("");
      return onChange(0);
    }
    if (v.length < 4) {
      return setMessage({ text: `Type all four digits. Still showing ${applied}.` });
    }
    const y = parseInt(v, 10);
    if (!inRange(y)) {
      return setMessage({ text: `${RANGE_MSG} Still showing ${applied}.`, error: true });
    }
    setAgeText(ageInStory(y, storyYear));
    onChange(y);
  };

  const fromAge = (ageRaw: string, inYear: number) => {
    if (ageRaw === "") {
      setMessage(null);
      setYearText("");
      onChange(0);
      return true;
    }
    const age = parseInt(ageRaw, 10);
    const born = inYear - age;
    if (!inRange(born)) {
      setMessage({
        text: `Age ${age} in ${inYear} means born ${born}. ${RANGE_MSG} Still showing ${applied}.`,
        error: true,
      });
      return false;
    }
    setMessage({
      text: (
        <>
          Age <b className="font-semibold text-ink">{age}</b> in {inYear} → born{" "}
          <b className="font-semibold text-ink">{born}</b>.
        </>
      ),
    });
    commit(born);
    return true;
  };

  const onAgeInput = (raw: string) => {
    const v = digits(raw).slice(0, 3);
    setAgeText(v);
    fromAge(v, storyYear);
  };

  const onStoryInput = (raw: string) => {
    const v = digits(raw).slice(0, 4);
    setStoryText(v);
    if (v.length < 4) return;
    const inYear = parseInt(v, 10);
    if (inYear === 0) return;
    if (ageText !== "" && !fromAge(ageText, inYear)) return;
    setStoryYear(inYear);
    if (ageText === "") setAgeText(ageInStory(year, inYear));
  };

  // Leaving a field with an incomplete or invalid value puts back what's applied.
  const restore = () => {
    setYearText(year ? String(year) : "");
    setAgeText(ageInStory(year, storyYear));
    setStoryText(String(storyYear));
    setMessage(null);
  };
  const onBlur = () => {
    const yearOk = yearText === (year ? String(year) : "");
    const ageOk = ageText === ageInStory(year, storyYear);
    const storyOk = storyText === String(storyYear);
    if (!yearOk || !ageOk || !storyOk) restore();
  };

  const step = (delta: number) => {
    const next = (year || 1990) + delta;
    if (!inRange(next)) return;
    setMessage(null);
    setAgeText(ageInStory(next, storyYear));
    commit(next);
  };

  const stepClass =
    `${filterFieldClass} grid h-11 place-items-center enabled:hover:bg-sunk`;
  const smallInput = `${inputClass} w-0 flex-1 px-1 text-center tabular-nums`;

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] gap-1">
        <button type="button" className={stepClass} disabled={year === MIN_YEAR} onClick={() => step(-1)} aria-label="One year earlier">
          <Minus size={15} aria-hidden="true" />
        </button>
        <div className="relative">
          <input
            id={id}
            className={`${inputClass} h-11 text-center text-[1.05rem] font-semibold tabular-nums tracking-[0.04em]`}
            inputMode="numeric"
            placeholder="Any year"
            autoComplete="off"
            value={yearText}
            onChange={(e) => onYearInput(e.target.value)}
            onBlur={onBlur}
          />
          {!!year && (
            <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center"
              aria-label="Clear birth year" onClick={() => onYearInput("")}>
              <X size={16} aria-hidden />
            </button>
          )}
        </div>
        <button type="button" className={stepClass} disabled={year >= MAX_YEAR} onClick={() => step(1)} aria-label="One year later">
          <Plus size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 text-[0.82rem] text-muted">
        <span>or age</span>
        <input
          className={`${smallInput} max-w-16`}
          inputMode="numeric"
          aria-label="Age"
          autoComplete="off"
          value={ageText}
          onChange={(e) => onAgeInput(e.target.value)}
          onBlur={onBlur}
        />
        <span>in</span>
        <input
          className={smallInput}
          inputMode="numeric"
          aria-label="Year the story is set"
          autoComplete="off"
          value={storyText}
          onChange={(e) => onStoryInput(e.target.value)}
          onBlur={onBlur}
        />
      </div>
      <p
        className={`empty:hidden text-[0.76rem] leading-snug ${message?.error ? "text-danger" : "text-muted"}`}
        aria-live="polite"
      >
        {message?.text}
      </p>
    </div>
  );
}
