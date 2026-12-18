import { useId, type ReactNode } from "react";

export interface SegmentedTab<T extends string> {
  id: T;
  label: ReactNode;
  /** Small figure after the label, such as a count. */
  badge?: ReactNode;
  /** Shown but cannot be chosen. */
  disabled?: boolean;
}

export interface SegmentedTabsProps<T extends string> {
  tabs: readonly SegmentedTab<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name of the tab list. */
  label: string;
  /** `id` prefix of the tabs and panel (for `aria-controls`); `TabPanel` takes the same `idPrefix`. */
  idPrefix?: string;
  /** Leave the track without a background, so the control sits on whatever is behind it. */
  transparent?: boolean;
  /** False when no panel follows the tabs (a filter), so the tabs do not point at one. */
  hasPanel?: boolean;
  /** Smaller and closer together, for a filter. The chosen tab takes the accent color. */
  compact?: boolean;
}

/** The motion is declared once and switched off for visitors who ask for less of it. */
const CSS = `
.bo-seg-pill{transition:transform .3s cubic-bezier(.3,.7,.2,1)}
.bo-seg-tab{transition:color .2s}
.bo-seg-tab:hover{color:var(--color)!important}
:root.t_dark .bo-seg-pill:not([data-compact]){background:color-mix(in srgb,white 16%,var(--background))!important}
.bo-pane{animation:bo-pane-in .35s ease-out}
@keyframes bo-pane-in{from{opacity:0;transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){.bo-seg-pill,.bo-seg-tab{transition:none}.bo-pane{animation:none}}
.bo-seg-tab:focus-visible{outline:2px solid var(--accent-background);outline-offset:-2px}
`;

/**
 * Tabs as equal columns on a track, with a raised pill that slides to the chosen one. Keyboard: arrows, Home and End
 * move between tabs. The pill is placed by the chosen tab's index, so it needs no measuring and is right in the
 * server's HTML. Pair it with `TabPanel` for the content, which fades up as it arrives.
 */
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
  transparent = false,
  hasPanel = true,
  compact = false,
}: SegmentedTabsProps<T>) {
  const auto = useId();
  const prefix = idPrefix ?? auto;
  const index = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === value),
  );
  const pad = compact ? 2 : 4;
  const move = (to: number) => {
    const step = to >= index ? 1 : -1;
    // a disabled tab is skipped
    let at = (to + tabs.length) % tabs.length;
    for (let tries = 0; tabs[at].disabled && tries < tabs.length; tries++) {
      at = (at + step + tabs.length) % tabs.length;
    }
    const next = tabs[at];
    onChange(next.id);
    document.getElementById(`${prefix}-tab-${next.id}`)?.focus();
  };
  return (
    <>
      <style>{CSS}</style>
      <div
        role="tablist"
        aria-label={label}
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: `repeat(${String(tabs.length)}, minmax(0, 1fr))`,
          width: "100%",
          // like the landing page: equal columns, but never stretched far beyond what the labels need
          maxWidth: compact ? "max-content" : tabs.length * 180,
          boxSizing: "border-box",
          padding: compact ? 2 : 4,
          borderRadius: 12,
          background: transparent ? "transparent" : "color-mix(in srgb, currentColor 7%, transparent)",
        }}
      >
        <div
          aria-hidden
          className="bo-seg-pill"
          data-compact={compact || undefined}
          style={{
            position: "absolute",
            top: pad,
            bottom: pad,
            left: pad,
            width: `calc((100% - ${String(pad * 2)}px) / ${String(tabs.length)})`,
            borderRadius: compact ? 8 : 8,
            background: compact ? "var(--accent-background)" : "var(--background)",
            boxShadow: compact ? "none" : "0 1px 2px #0f172a0d, 0 8px 24px -12px #0f172a1f",
            transform: `translateX(${String(index * 100)}%)`,
          }}
        />
        {tabs.map((tab, position) => {
          const selected = tab.id === value;
          return (
            <button
              key={tab.id}
              id={`${prefix}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={hasPanel ? `${prefix}-panel` : undefined}
              disabled={tab.disabled}
              tabIndex={selected ? 0 : -1}
              className="bo-seg-tab"
              onClick={() => {
                onChange(tab.id);
              }}
              onKeyDown={(event) => {
                const keys: Record<string, number | undefined> = {
                  ArrowRight: position + 1,
                  ArrowLeft: position - 1,
                  Home: 0,
                  End: tabs.length - 1,
                };
                const to = keys[event.key];
                if (to !== undefined) {
                  event.preventDefault();
                  move(to);
                }
              }}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: compact ? 4 : 6,
                minHeight: compact ? 28 : 40,
                padding: compact ? "2px 10px" : "4px 8px",
                textWrap: "balance",
                lineHeight: 1.25,
                border: 0,
                borderRadius: 8,
                background: "transparent",
                color: selected
                  ? compact
                    ? "var(--accent-color)"
                    : "var(--color)"
                  : "var(--placeholder-color)",
                font: "inherit",
                fontSize: 14,
                fontWeight: 600,
                cursor: tab.disabled ? "default" : "pointer",
                opacity: tab.disabled ? 0.45 : 1,
              }}
            >
              {tab.label}
              {tab.badge !== undefined && (
                <span
                  style={{
                    fontSize: 12,
                    lineHeight: "18px",
                    padding: "0 6px",
                    borderRadius: 6,
                    background: selected ? (compact ? "transparent" : "var(--color-2)") : "transparent",
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** The content of `SegmentedTabs`' chosen tab. It is keyed by the tab, so each one fades up when it is shown. */
export function TabPanel({
  tab,
  idPrefix,
  children,
}: {
  tab: string;
  idPrefix: string;
  children: ReactNode;
}) {
  return (
    <div
      key={tab}
      id={`${idPrefix}-panel`}
      role="tabpanel"
      aria-labelledby={`${idPrefix}-tab-${tab}`}
      className="bo-pane"
    >
      {children}
    </div>
  );
}
