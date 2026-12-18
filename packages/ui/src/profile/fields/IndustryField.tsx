import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Input, Text } from "tamagui";
import { WithLocale, useI18n } from "../../i18n/context";
import { useControlProps } from "../../shared/controls";
import { useFixedChoices, useProfileChoices } from "../store";
import { firstError, naicsTextSchema, type FieldError } from "../validation";
import { ClearButton, ErrorText, Labeled, borderOf, type ProfileFieldProps } from "./controls";

import type * as NaicsModule from "business-obligations/naics";
let naicsModule: Promise<typeof NaicsModule> | undefined;
/** Loads the NAICS code list on first use; it is a separate bundle. */
const loadNaics = () => (naicsModule ??= import("business-obligations/naics"));

/** Same surface as the shared Select's list. It is drawn in `document.body`, so no ancestor can clip or cover it. */
const listbox = {
  position: "fixed",
  zIndex: 1000,
  border: "1px solid var(--border-color)",
  borderRadius: 8,
  background: "var(--background)",
  boxShadow: "0 6px 20px rgba(0, 0, 0, 0.18)",
  overflow: "hidden",
} as const;

const optionStyle = {
  display: "flex",
  gap: 12,
  padding: "8px 12px",
  fontSize: 14,
  cursor: "pointer",
} as const;

function IndustryControl({ id }: { id: string }) {
  const { m } = useI18n();
  const [choices, set] = useProfileChoices();
  const controlProps = useControlProps();
  const listId = `${id}-list`;
  const value = choices.naics;
  const [text, setText] = useState(value);
  // `undefined` until a search has run; an empty list is then "no match".
  const [results, setResults] = useState<{ code: string; title: string }[] | undefined>();
  const [active, setActive] = useState(-1);
  const [title, setTitle] = useState("");
  // A numeric code or prefix that is not in the catalog.
  const [unknown, setUnknown] = useState(false);
  const open = results !== undefined;
  const anchorRef = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const lastWritten = useRef<string | undefined>(undefined);
  const showSuggestions = useRef(false);
  // Where the list goes: under the input, as wide as it, followed while the page scrolls or resizes.
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number }>();
  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const place = () => {
      const box = anchorRef.current?.getBoundingClientRect();
      if (box) {
        setAnchor({ top: box.bottom + 4, left: box.left, width: box.width });
      }
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);
  const error: FieldError | undefined =
    firstError(naicsTextSchema, text.trim()) ?? (unknown ? "naicsUnknown" : undefined);
  const errorId = `${id}-error`;
  // Tamagui's `role` type has no "combobox", but the attributes reach the input.
  const comboboxProps = {
    role: "combobox",
    "aria-expanded": open,
    "aria-controls": listId,
    "aria-autocomplete": "list",
    "aria-activedescendant": open && active >= 0 && results.length > 0 ? `${listId}-${active}` : undefined,
  } as object;

  // A shared link or Back can change the value; an input commit must not overwrite newer text.
  useEffect(() => {
    if (lastWritten.current === value) {
      lastWritten.current = undefined;
      return;
    }
    const version = ++request.current;
    setText(value);
    setTitle("");
    setUnknown(false);
    setResults(undefined);
    if (value.length < 2 || value.length > 6) {
      return;
    }
    void loadNaics().then((module) => {
      if (version !== request.current) {
        return;
      }
      const known = module.naicsTitle(value);
      setTitle(known ?? "");
      setUnknown(known === undefined);
    });
  }, [value]);

  const commit = (code: string, name: string) => {
    setTitle(name);
    setUnknown(false);
    if (code !== value) {
      lastWritten.current = code;
      set({ naics: code });
    }
  };
  const close = () => {
    showSuggestions.current = false;
    setResults(undefined);
  };
  const type = (typed: string) => {
    const version = ++request.current;
    const query = typed.trim();
    const numeric = /^\d+$/.test(query);
    setText(typed);
    setUnknown(false);
    setResults(undefined);
    setActive(-1);
    if (!query) {
      close();
      commit("", "");
      return;
    }
    showSuggestions.current = true;
    if ((!numeric && query.length < 2) || (numeric && query.length > 6)) {
      return;
    }
    void loadNaics().then((module) => {
      if (version !== request.current) {
        return;
      }
      const name = numeric ? module.naicsTitle(query) : undefined;
      if (name !== undefined) {
        commit(query, name);
      } else {
        setUnknown(numeric && query.length >= 2);
      }
      if (!showSuggestions.current) {
        return;
      }
      const matches = module.searchNaics(query, 6);
      setResults(matches);
      // Enter must never silently select a narrower industry when the user typed an incomplete/unknown number.
      setActive(numeric && name === undefined ? -1 : matches.length ? 0 : -1);
    });
  };
  const pick = (code: string, name: string) => {
    request.current++;
    setText(code);
    close();
    commit(code, name);
  };
  const clear = () => {
    request.current++;
    setText("");
    close();
    commit("", "");
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open || results.length === 0) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : results.length - 1;
      setActive(
        active < 0 ? (event.key === "ArrowDown" ? 0 : results.length - 1) : (active + step) % results.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const chosen = active >= 0 ? results.at(active) : undefined;
      if (chosen) {
        pick(chosen.code, chosen.title);
      }
    } else if (event.key === "Escape") {
      close();
    }
  };

  return (
    <Labeled id={id} label={m.profile.industry} hint={m.profileForm.hints.industry}>
      {/* keydown bubbles up from the input, so the arrows, Enter and Escape work whichever element has the focus */}
      <div
        ref={anchorRef}
        style={{ position: "relative", width: "100%" }}
        onKeyDown={onKeyDown}
        onBlur={() => setTimeout(close, 120)}
      >
        <Input
          id={id}
          value={text}
          onChangeText={type}
          width="100%"
          {...controlProps}
          borderColor={borderOf(error)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          paddingLeft={10}
          paddingRight={text ? 36 : 10}
          autoComplete="off"
          placeholder={m.profile.industryPlaceholder}
          {...comboboxProps}
        />
        {text ? <ClearButton label={m.profile.clear} onClear={clear} /> : null}
        {open && anchor
          ? createPortal(
              <div id={listId} role="listbox" style={{ ...listbox, ...anchor }}>
                {results.length === 0 ? (
                  <div style={{ ...optionStyle, color: "var(--placeholder-color)" }}>
                    {m.profile.industryNone}
                  </div>
                ) : (
                  results.map((result, index) => (
                    <div
                      key={result.code}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      style={{
                        ...optionStyle,
                        background: index === active ? "var(--color4, rgba(127,127,127,.2))" : "transparent",
                      }}
                      onMouseEnter={() => {
                        setActive(index);
                      }}
                      // pressing must not take the focus from the input, or the list would close before the click lands
                      onMouseDown={(event) => {
                        event.preventDefault();
                      }}
                      onClick={() => {
                        pick(result.code, result.title);
                      }}
                    >
                      <strong style={{ minWidth: 56 }}>{result.code}</strong>
                      <span style={{ flex: 1 }}>{result.title}</span>
                    </div>
                  ))
                )}
              </div>,
              document.body,
            )
          : null}
      </div>
      {error ? (
        <ErrorText id={errorId} error={error} />
      ) : (
        <Text fontSize="sm" color="placeholder-color">
          {title || (value ? m.profile.industryCode(value) : m.profile.industryEmpty)}
        </Text>
      )}
    </Labeled>
  );
}

/**
 * The business's NAICS code. Digits are the code itself (any 2 to 6 digits); words search the code list, and picking
 * a result fills in its code. Reads and writes `?naics=`, so the address stays a plain `naics=722511`. The code
 * list is a separate bundle (`business-obligations/naics`), loaded when the person starts typing.
 */
export function IndustryField({ locale, messages, id }: ProfileFieldProps) {
  const generated = useId();
  if (useFixedChoices().has("naics")) {
    return null;
  }
  return (
    <WithLocale locale={locale} messages={messages}>
      <IndustryControl id={id ?? generated} />
    </WithLocale>
  );
}
