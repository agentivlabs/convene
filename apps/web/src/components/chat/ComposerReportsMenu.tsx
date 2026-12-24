import { useGT } from "gt-react";
import { FileTextIcon, SearchIcon, XIcon } from "lucide-react";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { isElementOfAnyWindow, useOwnerWindow } from "~/lib/ownerWindow";
import { cn } from "~/lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ScrollArea } from "../ui/scroll-area";
import { ComposerBanner } from "./ComposerBanner";
import {
  VAULT_REPORTS,
  VAULT_REPORT_COUNT_BY_GROUP,
  VAULT_REPORT_GROUPS,
  filterVaultReports,
  formatVaultReportAvailabilityLabel,
  type VaultReportGroupFilter,
  type VaultReportItem,
} from "./vaultReportsCatalog";

export const ComposerReportsMenu = memo(function ComposerReportsMenu(props: {
  composerFormRef: RefObject<HTMLFormElement | null>;
  onSelect: (report: VaultReportItem) => void;
  onClose: () => void;
}) {
  const { onSelect, onClose } = props;
  const gt = useGT();
  const view = useOwnerWindow();
  const headingId = useId();
  const listId = useId();
  const searchInputId = useId();

  const drawerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<VaultReportGroupFilter>("all");
  const [highlightedId, setHighlightedId] = useState<string | null>(VAULT_REPORTS[0]?.id ?? null);

  const filteredReports = filterVaultReports(query, selectedGroup);
  const activeReport =
    filteredReports.find((report) => report.id === highlightedId) ?? filteredReports[0] ?? null;

  const groupedReports = VAULT_REPORT_GROUPS.map((group) => {
    const reports = filteredReports.filter((report) => report.groupId === group.id);
    const standardReports = reports.filter((report) => report.kind === "standard-report");
    const focusedViews = reports.filter((report) => report.kind === "focused-view");
    const generalViews = reports.filter((report) => report.kind === "general-view");
    return {
      group,
      reports,
      standardReports,
      focusedViews,
      generalViews,
    };
  }).filter((section) => section.reports.length > 0);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- scrolls the keyboard-highlighted report option into view inside the scroll viewport
  useLayoutEffect(() => {
    if (!activeReport || !drawerRef.current) return;
    const option = drawerRef.current.querySelector<HTMLElement>(
      `[data-report-id="${CSS.escape(activeReport.id)}"]`,
    );
    option?.scrollIntoView({ block: "nearest" });
  }, [activeReport?.id]);

  const closeOnOutsidePointer = useEffectEvent((event: PointerEvent) => {
    const drawer = drawerRef.current;
    if (drawer && event.composedPath().includes(drawer)) {
      return;
    }
    onClose();
  });

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return;
    const drawer = drawerRef.current;
    if (!drawer) return;
    const target = event.target;
    if (!isElementOfAnyWindow(target)) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (!drawer.contains(target)) {
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (filteredReports.length === 0) return;
      if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      const currentIndex = filteredReports.findIndex((report) => report.id === activeReport?.id);
      const offset = event.key === "ArrowDown" ? 1 : -1;
      const normalizedIndex = currentIndex >= 0 ? currentIndex : offset === 1 ? -1 : 0;
      const nextIndex =
        (normalizedIndex + offset + filteredReports.length) % filteredReports.length;
      setHighlightedId(filteredReports[nextIndex]?.id ?? null);
      return;
    }

    if (event.key === "Enter") {
      if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return;
      if (target.closest("[data-reports-group-pill]") || target.closest("[data-reports-control]")) {
        return;
      }
      if (!activeReport) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect(activeReport);
    }
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- focuses the search input on open and wires outside-click and keyboard dismissal listeners
  useEffect(() => {
    const rafId = view.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    const onPointerDown = (event: PointerEvent) => closeOnOutsidePointer(event);
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    view.document.addEventListener("pointerdown", onPointerDown, true);
    view.addEventListener("keydown", onKeyDown, true);
    return () => {
      view.cancelAnimationFrame(rafId);
      view.document.removeEventListener("pointerdown", onPointerDown, true);
      view.removeEventListener("keydown", onKeyDown, true);
    };
  }, [view]);

  const isFiltered = query.trim().length > 0 || selectedGroup !== "all";
  const activeOptionId = activeReport ? `${listId}-${activeReport.id}` : undefined;

  const renderReportRow = (report: VaultReportItem) => {
    const isActive = activeReport?.id === report.id;
    const availabilityLabel = formatVaultReportAvailabilityLabel(report.availability);
    return (
      <button
        key={report.id}
        id={`${listId}-${report.id}`}
        type="button"
        role="option"
        aria-selected={isActive}
        data-report-id={report.id}
        data-report-kind={report.kind}
        data-report-availability={report.availability}
        className={cn(
          "flex w-full min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg px-2.5 py-1.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(max-height:700px)]:py-1",
          isActive ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent/60",
        )}
        onMouseMove={() => {
          if (highlightedId !== report.id) {
            setHighlightedId(report.id);
          }
        }}
        onFocus={() => setHighlightedId(report.id)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onSelect(report)}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate font-medium text-xs">{report.title}</span>
          <Badge size="sm" variant="secondary" className="shrink-0">
            {report.requirementCode}
          </Badge>
          <Badge
            size="sm"
            variant={report.availability === "generated" ? "info" : "outline"}
            className="shrink-0"
          >
            {availabilityLabel}
          </Badge>
        </span>
        <span className="min-w-0 truncate text-muted-foreground text-xs">{report.description}</span>
      </button>
    );
  };

  return (
    <ComposerBanner.Surface
      ref={drawerRef}
      role="dialog"
      aria-label={gt`Vault reports`}
      data-composer-reports-drawer="true"
      className="flex min-h-0 w-full flex-col overflow-hidden pb-(--chat-composer-attachment-overlap)"
    >
      <div className="flex min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 py-1 sm:px-3.5 sm:py-2.5 [@media(max-height:700px)]:py-1">
        <div className="flex min-w-0 items-center gap-2">
          <FileTextIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 id={headingId} className="shrink-0 font-medium text-foreground text-sm">
              {gt`Reports`}
            </h2>
            <span className="min-w-0 truncate text-muted-foreground text-xs [@media(max-height:520px)]:hidden">
              {isFiltered
                ? gt`${{ count: filteredReports.length }} of ${{ total: VAULT_REPORTS.length }} Vault report choices`
                : gt`${{ total: VAULT_REPORTS.length }} Vault report choices`}
            </span>
          </div>
        </div>
        <Button
          data-reports-control="close"
          size="icon-xs"
          variant="ghost-muted"
          aria-label={gt`Close reports menu`}
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>

      <div className="flex min-w-0 shrink-0 flex-col gap-1 border-b border-border/60 px-3 py-1 sm:gap-2 sm:px-3.5 sm:py-2.5 [@media(max-height:700px)]:gap-1 [@media(max-height:700px)]:py-1">
        <div className="relative min-w-0">
          <label htmlFor={searchInputId} className="sr-only">
            {gt`Filter reports by name, standard, requirement, or topic`}
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={searchInputId}
            ref={searchInputRef}
            nativeInput
            size="compact"
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={gt`Filter by standard (CIP-002–015), report name, or topic...`}
            className="w-full [&_[data-slot=input]]:ps-8 [&_[data-slot=input]]:pe-7"
          />
          {query.length > 0 ? (
            <Button
              data-reports-control="clear-query"
              size="icon-micro"
              variant="ghost-muted"
              aria-label={gt`Clear report filter`}
              className="absolute top-1/2 right-1.5 z-10 -translate-y-1/2"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus({ preventScroll: true });
              }}
            >
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label={gt`Filter reports by standard or view group`}
          className="flex min-w-0 items-center gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            data-reports-group-pill="all"
            aria-pressed={selectedGroup === "all"}
            className={cn(
              "inline-flex h-5.5 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 font-medium text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-6 sm:px-2.5 [@media(max-height:520px)]:h-5",
              selectedGroup === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/70 bg-secondary/60 text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
            )}
            onClick={() => setSelectedGroup("all")}
          >
            <span>{gt`All`}</span>
            <span className="tabular-nums opacity-80">({VAULT_REPORTS.length})</span>
          </button>
          {VAULT_REPORT_GROUPS.map((group) => {
            const isSelected = selectedGroup === group.id;
            const count = VAULT_REPORT_COUNT_BY_GROUP[group.id];
            return (
              <button
                key={group.id}
                type="button"
                data-reports-group-pill={group.id}
                aria-pressed={isSelected}
                className={cn(
                  "inline-flex h-5.5 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 font-medium text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-6 sm:px-2.5 [@media(max-height:520px)]:h-5",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-secondary/60 text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                )}
                onClick={() => setSelectedGroup(group.id)}
              >
                <span>{group.shortLabel}</span>
                <span className="tabular-nums opacity-80">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredReports.length > 0 ? (
        <ScrollArea
          scrollFade
          focusRing={false}
          className="flex h-auto min-h-0 max-h-72 flex-1 flex-col [&_[data-slot=scroll-area-viewport]]:h-auto [&_[data-slot=scroll-area-viewport]]:min-h-0 [&_[data-slot=scroll-area-viewport]]:flex-1"
          data-reports-scroll-area="true"
        >
          <div
            id={listId}
            role="listbox"
            aria-label={gt`Vault report choices`}
            className="flex min-w-0 flex-col gap-1.5 px-2 py-1.5 sm:gap-2 sm:py-2 [@media(max-height:700px)]:gap-1.5 [@media(max-height:700px)]:py-1.5"
          >
            {groupedReports.map(
              ({ group, reports, standardReports, focusedViews, generalViews }) => {
                const groupHeading =
                  group.id === "general" ? group.title : `${group.standardCode} · ${group.title}`;
                const hasFocusedSeparation = Boolean(group.focusedSectionLabel);
                return (
                  <section
                    key={group.id}
                    aria-label={groupHeading}
                    data-reports-group={group.id}
                    className="flex min-w-0 flex-col gap-0.5"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2 px-2 pt-0.5 pb-0.5 sm:pt-1">
                      <span className="truncate font-medium text-muted-foreground text-xs">
                        {groupHeading}
                      </span>
                      <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                        {group.standardVersion
                          ? `${group.standardVersion} · ${reports.length}`
                          : reports.length}
                      </span>
                    </div>

                    {generalViews.map(renderReportRow)}

                    {hasFocusedSeparation ? (
                      <>
                        {standardReports.length > 0 ? (
                          <div
                            data-reports-subgroup={`${group.id}:standard`}
                            className="flex min-w-0 flex-col gap-0.5"
                          >
                            <div className="px-2.5 pt-0.5 text-muted-foreground text-xs">
                              {gt`Standard report`}
                            </div>
                            {standardReports.map(renderReportRow)}
                          </div>
                        ) : null}
                        {focusedViews.length > 0 ? (
                          <div
                            data-reports-subgroup={`${group.id}:focused`}
                            className="flex min-w-0 flex-col gap-0.5"
                          >
                            <div className="px-2.5 pt-1 text-muted-foreground text-xs">
                              {group.focusedSectionLabel}
                            </div>
                            {focusedViews.map(renderReportRow)}
                          </div>
                        ) : null}
                      </>
                    ) : (
                      standardReports.map(renderReportRow)
                    )}
                  </section>
                );
              },
            )}
          </div>
        </ScrollArea>
      ) : (
        <div className="flex flex-col items-start gap-2 px-4 py-5">
          <p className="text-muted-foreground text-xs">{gt`No Vault reports match this filter.`}</p>
          <Button
            data-reports-control="reset-filter"
            size="xs"
            variant="outline"
            onClick={() => {
              setQuery("");
              setSelectedGroup("all");
              searchInputRef.current?.focus({ preventScroll: true });
            }}
          >
            {gt`Show all reports`}
          </Button>
        </div>
      )}

      <div className="hidden shrink-0 border-t border-border/60 px-3.5 py-2 sm:block [@media(max-height:700px)]:hidden">
        <p className="text-muted-foreground text-xs">
          {gt`Select a report to insert an editable plain-language request, or press Esc to ask in your own words.`}
        </p>
      </div>
    </ComposerBanner.Surface>
  );
});
