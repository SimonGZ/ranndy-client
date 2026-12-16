import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import InfiniteScroll from "react-infinite-scroll-component";
import { ChevronDown, Moon, Shuffle, SlidersHorizontal, Sun } from "lucide-react";
import { Name, NamePair } from "./types";
import {
  DEFAULT_QUERY,
  PAGE_SIZE,
  Query,
  isLock,
  lockValue,
  lockedName,
  namesUrl,
  parseQuery,
  summarize,
  toSearch,
} from "./lib/query";
import { useTheme } from "./useTheme";
import { API_URL, getJson } from "./lib/api";
import { useMediaQuery } from "./hooks/useMediaQuery";
import Filters from "./components/Filters";
import FilterSheet from "./components/FilterSheet";
import NameDrawer from "./components/NameDrawer";
import NameRow from "./components/NameRow";
import NameSkeleton from "./components/NameSkeleton";
import { EmptyState, EndOfList, ErrorState } from "./components/States";
import { LockChip } from "./components/ui";

type Status = "loading" | "ready" | "error";
interface NoMatch {
  first: boolean;
  last: boolean;
}

const toName = (p: NamePair): Name => ({
  first: p[0]?.name ?? "",
  last: p[1]?.name ?? "",
  gender: p[0]?.gender ?? "",
});

const writeNameToClipboard = async (name: string) => {
  await navigator.clipboard.writeText(name);
};

function App() {
  const [{ query, debounceFetch }, setQueryState] = useState(() => ({
    query: parseQuery(window.location.search),
    debounceFetch: false,
  }));
  const [pairs, setPairs] = useState<NamePair[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [noMatch, setNoMatch] = useState<NoMatch | null>(null);

  const [storyYear, setStoryYear] = useState(() => new Date().getFullYear());
  // Keep the displayed pair stable while a lock refreshes the directory.
  const [selected, setSelected] = useState<NamePair | null>(null);
  const prefixes = useRef({ fstartswith: "", sstartswith: "" });
  const [lastViewedIndex, setLastViewedIndex] = useState<number | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const canShowSidebar = useMediaQuery("(min-width: 48rem)");
  const { isDarkMode, toggleDarkMode } = useTheme();

  const abortRef = useRef<AbortController | null>(null);

  const updateQuery = useCallback((changes: Partial<Query>, debounceFetch = false) => {
    setQueryState((prev) => ({ query: { ...prev.query, ...changes }, debounceFetch }));
  }, []);

  // ---------- fetching ----------
  const fetchPage = useCallback(async (q: Query, initial: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (initial) {
      // Drop the old results now, so a failed request for new filters can
      // never leave names from the previous filters on screen.
      setPairs([]);
      setNoMatch(null);
      setStatus("loading");
    }
    setError(null);

    try {
      const body = await getJson<{ names?: NamePair[]; noMatch?: NoMatch }>(
        namesUrl(API_URL, q), controller.signal,
      );
      if (controller.signal.aborted) return;
      const page = body.names ?? [];
      // Older API versions echo unmatched prefixes without an id.
      const valid = page.filter((p) => p[0]?.id && p[1]?.id);

      if (initial) {
        setPairs(valid);
        setNoMatch(
          valid.length === 0
            ? body.noMatch ?? {
                first: page.length > 0 && page.every((p) => !p[0]?.id),
                last: page.length > 0 && page.every((p) => !p[1]?.id),
              }
            : null,
        );
      } else {
        setPairs((prev) => [...prev, ...valid]);
      }
      setHasMore(page.length === PAGE_SIZE && valid.length > 0);
      setStatus("ready");
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error("Error fetching names:", err);
      setError((err as Error).message);
      setStatus("error");
      setHasMore(false);
    }
  }, []);

  useEffect(() => {
    setLastViewedIndex(null);
    let timer: number | undefined;
    if (debounceFetch) {
      setStatus("loading");
      timer = window.setTimeout(() => void fetchPage(query, true), 250);
    } else {
      void fetchPage(query, true);
    }
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query, debounceFetch, fetchPage]);

  // ---------- URL sync ----------
  useEffect(() => {
    const search = toSearch(query);
    if (window.location.search !== search) {
      history.replaceState(null, "", `${window.location.pathname}${search}${window.location.hash}`);
    }
  }, [query]);

  useEffect(() => {
    const onPop = () => {
      setSelected(null);
      prefixes.current = { fstartswith: "", sstartswith: "" };
      updateQuery(parseQuery(window.location.search));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [updateQuery]);

  useEffect(() => {
    if (canShowSidebar) setSheetOpen(false);
  }, [canShowSidebar]);

  // New filters start at the top of the list.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [query]);

  // ---------- actions ----------
  const lockedFirst = lockedName(query.fstartswith);
  const lockedLast = lockedName(query.sstartswith);

  const unlock = (field: "fstartswith" | "sstartswith") => {
    updateQuery({ [field]: prefixes.current[field] });
  };

  const toggleLock = (field: "fstartswith" | "sstartswith", name: string) => {
    // Disable navigation immediately, before the fetch effect runs.
    setPairs([]);
    setStatus("loading");
    setLastViewedIndex(null);
    if (query[field] === lockValue(name)) return unlock(field);
    if (!isLock(query[field])) prefixes.current[field] = query[field];
    updateQuery({ [field]: lockValue(name) });
  };

  const lockChips = (lockedFirst || lockedLast) && (
    <>
      {lockedFirst && (
        <LockChip name={lockedFirst} onUnlock={() => unlock("fstartswith")} />
      )}
      {lockedLast && (
        <LockChip name={lockedLast} onUnlock={() => unlock("sstartswith")} />
      )}
    </>
  );

  const viewName = (index: number) => {
    setLastViewedIndex(index);
    setSelected(pairs[index]);
  };

  // ---------- list body ----------
  const renderEmpty = () => {
    const firstLetters = !isLock(query.fstartswith) && query.fstartswith;
    const lastLetters = !isLock(query.sstartswith) && query.sstartswith;
    if (noMatch?.first && lockedFirst) {
      return (
        <EmptyState
          title={`No names with “${lockedFirst}” match these filters`}
          body="The locked first name isn’t in the data for this gender or birth year."
          action={`Unlock ${lockedFirst}`}
          onAction={() => unlock("fstartswith")}
        />
      );
    }
    if (noMatch?.first && firstLetters) {
      return (
        <EmptyState
          mark={`“${firstLetters}…”`}
          title={`No first names start with “${firstLetters}”`}
          body="Try fewer letters, or set Popularity to Any to include rarer names."
          action="Clear letters"
          onAction={() => updateQuery({ fstartswith: "" })}
        />
      );
    }
    if (noMatch?.last && lastLetters) {
      return (
        <EmptyState
          mark={`“${lastLetters}…”`}
          title={`No surnames start with “${lastLetters}”`}
          body="Try fewer letters, or set Frequency to Any to include rarer surnames."
          action="Clear letters"
          onAction={() => updateQuery({ sstartswith: "" })}
        />
      );
    }
    return (
      <EmptyState
        title="No names match these filters"
        body="Try setting one of the filters back to Any."
        action="Reset filters"
        onAction={() => updateQuery(DEFAULT_QUERY)}
      />
    );
  };

  const renderList = () => {
    if (status === "loading") return <NameSkeleton count={14} />;
    if (status === "error" && pairs.length === 0)
      return <ErrorState detail={error ?? undefined} onRetry={() => void fetchPage(query, true)} />;
    if (pairs.length === 0) return renderEmpty();

    return (
      <InfiniteScroll
        dataLength={pairs.length}
        next={() => void fetchPage(query, false)}
        hasMore={hasMore}
        loader={<p className="py-4 text-center text-[0.85rem] text-muted">Loading more names…</p>}
        endMessage={status === "error" ? null : <EndOfList />}
        style={{ overflow: "visible" }}
      >
        <ul className="directory">
          {pairs.map((pair, i) => (
            <NameRow
              key={i}
              name={toName(pair)}
              lockedFirst={!!lockedFirst}
              lockedLast={!!lockedLast}
              lastViewed={lastViewedIndex === i}
              onOpen={() => viewName(i)}
            />
          ))}
        </ul>
        {status === "error" && (
          <ErrorState compact detail={error ?? undefined} onRetry={() => void fetchPage(query, false)} />
        )}
      </InfiniteScroll>
    );
  };

  // Browsing in the drawer doesn't trigger the directory's scroll listener.
  useEffect(() => {
    if (selected && hasMore && lastViewedIndex === pairs.length - 1) {
      void fetchPage(query, false);
    }
  }, [selected, hasMore, lastViewedIndex, pairs.length, fetchPage, query]);

  const closeDetails = () => {
    setSelected(null);
    // Native dialog focus returns to the opener, which may be several names back.
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>('.directory-name[aria-current="true"]')?.focus();
    });
  };

  // After a lock change, browse from the start without repeating the open name.
  const startsWithSelection = selected && pairs[0] &&
    selected[0]?.id === pairs[0][0]?.id && selected[1]?.id === pairs[0][1]?.id;
  const nextIndex = lastViewedIndex !== null ? lastViewedIndex + 1 : Number(!!startsWithSelection);
  const selectedName = selected ? toName(selected) : null;
  const filterLabel = canShowSidebar ? (showSidebar ? "Hide filters" : "Show filters") : "Filters";

  const sidebarVisible = canShowSidebar && showSidebar;
  const filters = {
    query, onQueryChange: updateQuery, storyYear, setStoryYear, onUnlock: unlock,
    noMatch: status === "ready" ? noMatch : null,
  };
  const editBirthYear = () => {
    // Keep focus inside the tap event so mobile keyboards can open.
    flushSync(() => canShowSidebar ? setShowSidebar(true) : setSheetOpen(true));
    const field = document.getElementById(canShowSidebar ? "side-year" : "sheet-year");
    if (field instanceof HTMLInputElement) {
      field.focus({ preventScroll: true });
      field.select();
      field.scrollIntoView({ block: "nearest" });
    }
  };

  const toggleFilters = () => canShowSidebar ? setShowSidebar(!showSidebar) : setSheetOpen(true);

  return (
    <div className="min-h-dvh">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand">
            <img src={import.meta.env.BASE_URL + "specs.svg"} alt="" width="88" height="66" />
            <h1>Ranndy</h1>
            <button
              type="button"
              className="year-shortcut"
              onClick={editBirthYear}
              aria-haspopup={canShowSidebar ? undefined : "dialog"}
            >
              <span>Birth year <ChevronDown size={14} aria-hidden /></span>
              <strong className={query.year ? "dated" : undefined}>{query.year || "Any"}</strong>
            </button>
          </div>
          <div className="masthead-tools">
            <button
              type="button"
              onClick={toggleFilters}
              aria-expanded={canShowSidebar ? showSidebar : sheetOpen}
              aria-haspopup={canShowSidebar ? undefined : "dialog"}
            >
              <SlidersHorizontal size={19} aria-hidden />{filterLabel}
            </button>
            <button type="button" onClick={() => updateQuery({})} disabled={status === "loading" || !!(lockedFirst && lockedLast)}>
              <Shuffle size={18} aria-hidden />Shuffle
            </button>
            <button type="button" onClick={toggleDarkMode} aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}>
              {isDarkMode ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      <div className="directory-layout">
        {sidebarVisible && (
          <aside aria-label="Filters" className="filter-column">
            <h2 className="sr-only">Filters</h2>
            <Filters {...filters} idPrefix="side" />
          </aside>
        )}

        <main className="min-w-0 flex-1">
          <div className="directory-controls">
            {!sidebarVisible && (
              <button type="button" className="criteria" onClick={toggleFilters}>
                {summarize(query).map((criterion) => <span key={criterion}>{criterion}</span>)}
                {!!query.year && <strong className="md:hidden"><span className="sr-only">Born in </span>{query.year}</strong>}
              </button>
            )}
            {lockChips && <div className="flex flex-wrap gap-2 py-2">{lockChips}</div>}
          </div>
          <div aria-busy={status === "loading"}>{renderList()}</div>
        </main>
      </div>

      {!canShowSidebar && (
        <FilterSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          {...filters}
          status={status === "error" && pairs.length ? "ready" : status}
          onRetry={() => void fetchPage(query, true)}
        />
      )}

      <NameDrawer
        namePair={selected}
        onPrevious={lastViewedIndex !== null && lastViewedIndex > 0
          ? () => viewName(lastViewedIndex - 1) : undefined}
        onNext={nextIndex < pairs.length ? () => viewName(nextIndex) : undefined}
        onClose={closeDetails}
        onCopy={writeNameToClipboard}
        onLockFirst={() => selectedName && toggleLock("fstartswith", selectedName.first)}
        onLockLast={() => selectedName && toggleLock("sstartswith", selectedName.last)}
        isFirstNameLocked={!!selectedName && query.fstartswith === lockValue(selectedName.first)}
        isLastNameLocked={!!selectedName && query.sstartswith === lockValue(selectedName.last)}
        birthYear={query.year}
      />
    </div>
  );
}

export default App;
