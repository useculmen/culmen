"use client";

import { codeFieldMessages, highlightCode, lineNumberDigits } from "@culmen/core";
import {
  createCodeLines,
  createCodeRuns,
  createCodeSession,
  type CodeProblem,
  type CodeSessionOptions,
} from "@culmen/core/engines/code";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { classes } from "../classes.ts";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { textKeptByHydration, useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { speakQuietly } from "../speak.ts";
import { useTextChange } from "../text-change.ts";
import { useKept } from "../use-kept.ts";
import { DrawnCode, Problems, Suggestions, optionId } from "./parts.tsx";
import type { CodeFieldProps } from "./types.ts";

const announceDelay = 1000;

const none: readonly CodeProblem[] = [];

const noSuggestions = () => null;

const normalize = (text: string) => text.replaceAll(/\r\n?/g, "\n");

const createSession = (first: CodeSessionOptions) => {
  let options = first;
  return {
    session: createCodeSession(() => options),
    follow: (next: CodeSessionOptions) => {
      options = next;
    },
  };
};

export function CodeField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  lineNumbers = false,
  wrap = false,
  singleLine = false,
  tabIndents = false,
  language,
  highlight = highlightCode,
  completions,
  complete,
  problems: given,
  label,
  description,
  error,
  className,
  value,
  defaultValue,
  onValueChange,
  onInput,
  onKeyDown,
  onClick,
  onBlur,
  ref,
  ...rest
}: CodeFieldProps) {
  const id = useId();
  const { t } = useMessages(codeFieldMessages);
  const area = useRef<HTMLTextAreaElement>(null);
  const change = useTextChange({ value, defaultValue, onValueChange, onInput, ref, own: area });
  const isDrawn = useHydrated();
  const [typed, setTyped] = useState<string>();
  const [announced, setAnnounced] = useState("");
  const [wasOpen, setWasOpen] = useState(false);
  const problems = useKept(given ?? none);
  const text = normalize(value ?? typed ?? defaultValue ?? "");
  const [linesOf] = useState(createCodeLines);
  const lines = useMemo(
    () => linesOf(text, { language, highlight, problems }),
    [linesOf, text, language, highlight, problems],
  );
  const [runsOf] = useState(createCodeRuns);
  const runs = useMemo(() => runsOf(lines), [runsOf, lines]);
  const options = { runs, completions, complete, singleLine, tabIndents };
  const [{ session, follow }] = useState(() => createSession(options));
  const suggestions = useSyncExternalStore(session.subscribe, session.read, noSuggestions);
  const count = problems.length;
  const before = useRef(count);
  const hasHint = tabIndents && !singleLine;
  const hintId = hasHint ? `${id}-hint` : undefined;
  const problemsId = count > 0 ? `${id}-problems` : undefined;
  const news = suggestions
    ? t("codeField.suggestionCount", { count: suggestions.items.length })
    : announced;
  const problemNews =
    count === 0 ? t("codeField.noProblems") : t("codeField.problemCount", { count });

  const followText = () => setTyped(area.current!.value);
  useLayoutEffect(() => follow(options));
  useLayoutEffect(
    () => session.attach(area.current!, () => setTyped(area.current!.value)),
    [session],
  );
  useLayoutEffect(followText, [value, defaultValue]);
  useFormReset(area, () => {
    session.close();
    if (value !== undefined) area.current!.value = value;
    followText();
  });
  const isOpen = suggestions !== null;
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setAnnounced("");
  }
  useEffect(() => {
    if (before.current === count) return;
    const timer = setTimeout(() => {
      before.current = count;
      setAnnounced(problemNews);
    }, announceDelay);
    return () => clearTimeout(timer);
  }, [count, problemNews]);

  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <>
          <div
            className="culmen-code-field"
            data-size={size}
            data-line-numbers={lineNumbers ? "" : undefined}
            data-wrap={wrap ? "" : undefined}
            data-single-line={singleLine ? "" : undefined}
            style={
              lineNumbers
                ? ({
                    "--culmen-code-field-digits": lineNumberDigits(1, lines.length),
                  } as CSSProperties)
                : undefined
            }
          >
            <div className="culmen-code-field__sheet">
              <textarea
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                translate="no"
                {...rest}
                {...control}
                {...(value === undefined
                  ? { defaultValue: textKeptByHydration(defaultValue ?? "") }
                  : { value })}
                ref={change.ref}
                rows={isDrawn ? 1 : lines.length}
                className="culmen-code-field__input"
                aria-describedby={
                  classes(hintId, problemsId, control["aria-describedby"]) || undefined
                }
                aria-autocomplete={completions || complete ? "list" : undefined}
                aria-controls={suggestions ? `${id}-options` : undefined}
                aria-activedescendant={
                  suggestions ? optionId(id, suggestions.items, suggestions.active) : undefined
                }
                onInput={(event) => {
                  change.onInput(event);
                  setTyped(event.currentTarget.value);
                  session.typed(event.nativeEvent);
                }}
                onKeyDown={(event) => {
                  onKeyDown?.(event);
                  session.press(event.nativeEvent);
                }}
                onClick={(event) => {
                  onClick?.(event);
                  session.close();
                }}
                onBlur={(event) => {
                  onBlur?.(event);
                  session.close();
                }}
              />
              {isDrawn && <DrawnCode runs={runs} />}
            </div>
          </div>
          {suggestions && <Suggestions id={id} session={session} suggestions={suggestions} />}
          {problemsId && <Problems id={problemsId} session={session} problems={problems} />}
          {hasHint && (
            <p className="culmen-code-field__hint" id={hintId}>
              {t("codeField.tabHint")}
            </p>
          )}
          {(completions || complete || given) && (
            <p className="culmen-code-field__status" role="status" ref={speakQuietly}>
              {news}
            </p>
          )}
        </>
      )}
    </Field>
  );
}
