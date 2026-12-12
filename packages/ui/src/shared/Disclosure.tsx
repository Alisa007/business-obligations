import { useState, type ReactNode } from "react";
import { Text } from "tamagui";

/**
 * A quiet "show more" line with a small turning chevron, for text under a row. It is the browser's own `<details>`,
 * so it works without scripts and its text is in the page; only the marker is replaced.
 */
export function Disclosure({
  label,
  defaultOpen = false,
  indent = 0,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  /** Left padding in pixels, to line the text up with the row above. */
  indent?: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      open={open}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
      style={{ paddingLeft: indent }}
    >
      <summary
        style={{
          // `display: flex` also drops the marker in Safari, which `list-style` alone does not
          display: "flex",
          alignItems: "center",
          gap: 4,
          width: "fit-content",
          cursor: "pointer",
          listStyle: "none",
          color: "var(--placeholder-color)",
        }}
      >
        <svg
          aria-hidden
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: `rotate(${open ? "0" : "-90"}deg)`, transition: "transform 220ms ease-out" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        <Text fontSize="sm" fontWeight="600" color="placeholder-color">
          {label}
        </Text>
      </summary>
      {children}
    </details>
  );
}
