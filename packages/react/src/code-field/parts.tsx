"use client";

import { codeFieldMessages } from "@culmen/core";
import {
  textOfLines,
  watchRun,
  type CodeLine,
  type CodePart,
  type CodeCompletion,
  type CodeProblem,
  type CodeRun,
  type CodeSession,
  type CodeSuggestions,
} from "@culmen/core/engines/code";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMessages } from "../locale/locale.tsx";

const Part = ({ text, kind, problem }: CodePart) =>
  kind || problem ? (
    <span data-token={kind ?? undefined} data-problem={problem ?? undefined}>
      {text}
    </span>
  ) : (
    text
  );

const Line = memo(function Line({ parts, problem }: Pick<CodeLine, "parts" | "problem">) {
  return (
    <div className="culmen-code-field__line" data-problem={problem ?? undefined}>
      {parts.map((part, index) => (
        <Part key={index} {...part} />
      ))}
    </div>
  );
});

const Run = memo(function Run({ run, isAlone }: { run: CodeRun; isAlone: boolean }) {
  const [isNear, setNear] = useState(run.startsDrawn);
  const element = useRef<HTMLDivElement>(null);
  const isDrawn = isAlone || isNear;
  useEffect(() => watchRun(element.current!, setNear), []);
  return (
    <div
      ref={element}
      className="culmen-code-field__run"
      data-plain={isDrawn ? undefined : ""}
      style={isDrawn ? { counterReset: `culmen-code-line ${run.first}` } : undefined}
    >
      {isDrawn
        ? run.lines.map(({ id, parts, problem }) => (
            <Line key={id} parts={parts} problem={problem} />
          ))
        : textOfLines(run.lines)}
    </div>
  );
});

export function DrawnCode({ runs }: { runs: readonly CodeRun[] }) {
  return (
    <div
      className="culmen-code-block__code culmen-code-field__code"
      aria-hidden="true"
      translate="no"
    >
      {runs.map((run) => (
        <Run key={run.id} run={run} isAlone={runs.length === 1} />
      ))}
    </div>
  );
}

export const optionId = (id: string, items: readonly CodeCompletion[], index: number) =>
  `${id}-option-${index}-${encodeURIComponent(items[index]!.label)}`;

export function Suggestions({
  id,
  session,
  suggestions: { items, active },
}: {
  id: string;
  session: CodeSession;
  suggestions: CodeSuggestions;
}) {
  const { t } = useMessages(codeFieldMessages);
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => session.mountList(list.current!), [session]);
  return (
    <ul
      ref={list}
      className="culmen-combobox__content culmen-code-field__options"
      id={`${id}-options`}
      popover="manual"
      role="listbox"
      aria-label={t("codeField.suggestions")}
    >
      {items.map((item, index) => (
        <li
          key={optionId(id, items, index)}
          className="culmen-combobox__item culmen-code-field__option"
          id={optionId(id, items, index)}
          role="option"
          aria-selected={index === active}
          data-highlighted={index === active ? "" : undefined}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => session.choose(item)}
        >
          <span className="culmen-code-field__option-label">{item.label}</span>
          {item.description && (
            <span className="culmen-code-field__option-description">{item.description}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Problems({
  id,
  session,
  problems,
}: {
  id: string;
  session: CodeSession;
  problems: readonly CodeProblem[];
}) {
  const { t } = useMessages(codeFieldMessages);
  return (
    <ul className="culmen-code-field__problems" id={id} aria-label={t("codeField.problems")}>
      {problems.map((problem, index) => (
        <li key={index}>
          <button
            className="culmen-code-field__problem"
            type="button"
            data-level={problem.level ?? "error"}
            onClick={() => session.goTo(problem)}
          >
            <span className="culmen-code-field__place">
              {`${t(problem.level === "warning" ? "codeField.warning" : "codeField.error", {
                line: problem.line,
              })} `}
            </span>
            {problem.message}
          </button>
        </li>
      ))}
    </ul>
  );
}
