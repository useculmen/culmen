import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  codeFieldMessages,
  highlightCode,
  lineNumberDigits,
  type ChangeDetails,
  type CodeHighlighter,
  type SpecProps,
} from "@culmen/core";
import {
  createCodeLines,
  createCodeRuns,
  createCodeSession,
  textOfLines,
  watchRun,
  type CodeCompletion,
  type CodeCompletions,
  type CodeCompletionSource,
  type CodeLine,
  type CodeProblem,
  type CodeRun,
  type CodeSession,
} from "@culmen/core/engines/code";
import type spec from "@culmen/core/specs/code-field";
import { callHandler, createResetEffect, createTextChange, textChangeKeys } from "../change.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { createStoreSignal } from "../store-signal/store-signal.ts";

type CodeFieldSpecProps = SpecProps<typeof spec>;

export type CodeFieldSize = NonNullable<CodeFieldSpecProps["size"]>;

export interface CodeFieldProps
  extends
    CodeFieldSpecProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      keyof CodeFieldSpecProps | "value" | "children" | "rows" | "cols"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  value?: string;
  defaultValue?: string;
  language?: string;
  highlight?: CodeHighlighter | null;
  completions?: CodeCompletions;
  complete?: CodeCompletionSource;
  problems?: readonly CodeProblem[];
  tabIndents?: boolean;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

const announceDelay = 1000;

const normalize = (text: string) => text.replaceAll(/\r\n?/g, "\n");

function Line(props: { line: CodeLine }) {
  return (
    <div class="culmen-code-field__line" data-problem={props.line.problem ?? undefined}>
      <For each={props.line.parts} keyed={false}>
        {(part) => (
          <Show when={part().kind || part().problem} fallback={part().text}>
            <span data-token={part().kind ?? undefined} data-problem={part().problem ?? undefined}>
              {part().text}
            </span>
          </Show>
        )}
      </For>
    </div>
  );
}

function Run(props: { run: CodeRun; isAlone: boolean }) {
  const [isNear, setNear] = createSignal(untrack(() => props.run.startsDrawn));
  const lines = createMemo(() => props.run.lines);
  const isDrawn = () => props.isAlone || isNear();
  let element!: HTMLDivElement;
  onSettled(() => watchRun(element, setNear));
  return (
    <div
      ref={element}
      class="culmen-code-field__run"
      data-plain={isDrawn() ? undefined : ""}
      style={isDrawn() ? { "counter-reset": `culmen-code-line ${props.run.first}` } : undefined}
    >
      <Show when={isDrawn()} fallback={textOfLines(lines())}>
        <For each={lines()} keyed={(line) => line.id}>
          {(line) => <Line line={line()} />}
        </For>
      </Show>
    </div>
  );
}

function Suggestions(props: {
  id: string;
  label: string;
  session: CodeSession;
  items: readonly CodeCompletion[];
  active: number;
  optionId: (index: number) => string;
}) {
  let list!: HTMLUListElement;
  onSettled(() => props.session.mountList(list));
  return (
    <ul
      ref={list}
      class="culmen-combobox__content culmen-code-field__options"
      id={props.id}
      popover="manual"
      role="listbox"
      aria-label={props.label}
    >
      <For each={props.items} keyed={(item) => item.label}>
        {(item, index) => (
          <li
            class="culmen-combobox__item culmen-code-field__option"
            id={props.optionId(index())}
            role="option"
            aria-selected={index() === props.active ? "true" : "false"}
            data-highlighted={index() === props.active ? "" : undefined}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => props.session.choose(item())}
          >
            <span class="culmen-code-field__option-label">{item().label}</span>
            <Show when={item().description}>
              {(description) => (
                <span class="culmen-code-field__option-description">{description()}</span>
              )}
            </Show>
          </li>
        )}
      </For>
    </ul>
  );
}

export function CodeField(props: CodeFieldProps) {
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
      lineNumbers: false,
      wrap: false,
      singleLine: false,
      tabIndents: false,
      highlight: highlightCode,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "lineNumbers",
    "wrap",
    "singleLine",
    "tabIndents",
    "language",
    "highlight",
    "completions",
    "complete",
    "problems",
    "label",
    "description",
    "error",
    "class",
    "onKeyDown",
    "onClick",
    "onBlur",
    ...textChangeKeys,
  );
  const id = createUniqueId();
  const { t } = useMessages(codeFieldMessages);
  const change = createTextChange(merged);
  const [typed, setTyped] = createSignal<string>();
  const [isDrawn, setDrawn] = createSignal(false);
  const [announced, setAnnounced] = createSignal("");
  let area!: HTMLTextAreaElement;

  const text = () => typed() ?? normalize(merged.value ?? merged.defaultValue ?? "");
  const problems = () => merged.problems ?? [];
  const speaks = () => Boolean(merged.completions || merged.complete || merged.problems);
  const linesOf = createCodeLines();
  const lines = createMemo(() =>
    linesOf(text(), {
      language: merged.language,
      highlight: merged.highlight,
      problems: problems(),
    }),
  );
  const runsOf = createCodeRuns();
  const runs = createMemo(() => runsOf(lines()));
  const session = createCodeSession(() => ({
    runs: runs(),
    completions: merged.completions,
    complete: merged.complete,
    singleLine: merged.singleLine,
    tabIndents: merged.tabIndents,
  }));
  const suggestions = createStoreSignal(session.subscribe, session.read);
  const items = createMemo(() => suggestions()?.items ?? []);
  const isOpen = createMemo(() => items().length > 0);
  const optionId = (index: number) =>
    `${id}-option-${index}-${encodeURIComponent(items()[index]?.label ?? "")}`;
  const given = () => ({ value: merged.value, defaultValue: merged.defaultValue });
  const follow = ({ value }: ReturnType<typeof given>) => {
    if (value !== undefined && area.value !== normalize(value)) {
      area.value = value;
      session.close();
    }
    setTyped(area.value);
  };

  onSettled(() => {
    setDrawn(true);
    return session.attach(area, () => setTyped(area.value));
  });
  createEffect(given, (next) => follow(next));
  createResetEffect(
    () => area,
    () => {
      session.close();
      follow(given());
    },
  );
  const problemCount = createMemo(() => problems().length);
  let lastCount: number | undefined;
  createEffect(isOpen, (open) => {
    if (open) setAnnounced("");
  });
  createEffect(problemCount, (count) => {
    lastCount ??= count;
    if (lastCount === count) return;
    const timer = setTimeout(() => {
      lastCount = count;
      setAnnounced(
        count === 0 ? t("codeField.noProblems") : t("codeField.problemCount", { count }),
      );
    }, announceDelay);
    return () => clearTimeout(timer);
  });

  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <>
          <div
            class="culmen-code-field"
            data-size={merged.size}
            data-line-numbers={merged.lineNumbers ? "" : undefined}
            data-wrap={merged.wrap ? "" : undefined}
            data-single-line={merged.singleLine ? "" : undefined}
            style={
              merged.lineNumbers
                ? { "--culmen-code-field-digits": lineNumberDigits(1, lines().length) }
                : undefined
            }
          >
            <div class="culmen-code-field__sheet">
              <textarea
                autocapitalize="off"
                autocomplete="off"
                autocorrect="off"
                spellcheck="false"
                translate="no"
                {...rest}
                {...control}
                {...change.given()}
                ref={area}
                rows={isDrawn() ? 1 : lines().length}
                class="culmen-code-field__input"
                aria-describedby={
                  [
                    merged.tabIndents && !merged.singleLine ? `${id}-hint` : [],
                    problemCount() > 0 ? `${id}-problems` : [],
                    control["aria-describedby"] ?? [],
                  ]
                    .flat()
                    .join(" ") || undefined
                }
                aria-autocomplete={merged.completions || merged.complete ? "list" : undefined}
                aria-controls={isOpen() ? `${id}-options` : undefined}
                aria-activedescendant={isOpen() ? optionId(suggestions()!.active) : undefined}
                onBeforeInput={change.onBeforeInput}
                onInput={(event) => {
                  change.onInput(event);
                  setTyped(event.currentTarget.value);
                  session.typed(event);
                }}
                onKeyDown={(event) => {
                  callHandler(merged.onKeyDown, event);
                  session.press(event);
                }}
                onClick={(event) => {
                  callHandler(merged.onClick, event);
                  session.close();
                }}
                onBlur={(event) => {
                  callHandler(merged.onBlur, event);
                  session.close();
                }}
              />
              <Show when={isDrawn()}>
                <div
                  class="culmen-code-block__code culmen-code-field__code"
                  aria-hidden="true"
                  translate="no"
                >
                  <For each={runs()} keyed={(run) => run.id}>
                    {(run) => <Run run={run()} isAlone={runs().length === 1} />}
                  </For>
                </div>
              </Show>
            </div>
          </div>
          <Show when={isOpen()}>
            <Suggestions
              id={`${id}-options`}
              label={t("codeField.suggestions")}
              session={session}
              items={items()}
              active={suggestions()?.active ?? 0}
              optionId={optionId}
            />
          </Show>
          <Show when={problemCount() > 0}>
            <ul
              class="culmen-code-field__problems"
              id={`${id}-problems`}
              aria-label={t("codeField.problems")}
            >
              <For each={problems()} keyed={false}>
                {(problem) => (
                  <li>
                    <button
                      class="culmen-code-field__problem"
                      type="button"
                      data-level={problem().level ?? "error"}
                      onClick={() => session.goTo(problem())}
                    >
                      <span class="culmen-code-field__place">
                        {`${t(
                          problem().level === "warning" ? "codeField.warning" : "codeField.error",
                          { line: problem().line },
                        )} `}
                      </span>
                      {problem().message}
                    </button>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <Show when={merged.tabIndents && !merged.singleLine}>
            <p class="culmen-code-field__hint" id={`${id}-hint`}>
              {t("codeField.tabHint")}
            </p>
          </Show>
          <Show when={speaks()}>
            <p
              class="culmen-code-field__status"
              role="status"
              ref={createSpeaker(() => ({ level: "quiet" }))}
            >
              {isOpen() ? t("codeField.suggestionCount", { count: items().length }) : announced()}
            </p>
          </Show>
        </>
      )}
    </Field>
  );
}
