"use client";

import { announce } from "@culmen/core";
import {
  importStepTexts,
  importTexts,
  type ImportField,
  type ImportSessionOptions,
  type ImportState,
  type ImportStep,
} from "@culmen/core/engines/import";
import { describeEnded, jobTexts, type Job } from "@culmen/core/engines/jobs";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Heading } from "../heading/heading.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { Stepper } from "../stepper/stepper.tsx";
import { createOwnImport, useImportPart, ViewProvider, type RereadControl } from "./context.ts";
import { FileStep } from "./file-step.tsx";
import { FixStep, loadRowsSoon } from "./fix-step.tsx";
import { MatchStep } from "./match-step.tsx";
import { ResultStep } from "./result-step.tsx";
import type { DataImportProps } from "./types.ts";

const steps = ["file", "match", "fix", "result"] as const satisfies readonly ImportStep[];

const stopLeaving = (event: Event) => event.preventDefault();

const shapeOf = ({ step, reading, checking, sending, counts, alert, problems }: ImportState) =>
  JSON.stringify([
    step,
    reading.status,
    checking.status,
    sending?.status,
    counts.wrong,
    alert,
    problems.map(({ field, message, values }) => [field, message, values.length]),
  ]);

export function DataImport<const F extends readonly ImportField[]>({
  label,
  fields,
  onImport,
  check,
  onDone,
  table,
  limits,
  batch,
  savedMatch,
  onMatchChange,
  step: givenStep,
  defaultStep,
  onStepChange,
  list,
  timeZone,
  disabled = false,
  operator,
  actionNoun,
  headingLevel = 2,
  className,
  ref,
  onFocus,
  onBlur,
  ...rest
}: DataImportProps<F>) {
  const { t, locale } = useMessages(importTexts);
  const { t: jobText } = useMessages(jobTexts);
  const options = {
    label,
    fields,
    onImport,
    check,
    onDone,
    table,
    limits,
    batch,
    savedMatch,
    onMatchChange,
    step: givenStep,
    defaultStep,
    onStepChange,
    list,
    timeZone,
    disabled,
    locale,
    t,
  } as unknown as ImportSessionOptions;
  const [own] = useState(() => createOwnImport(options));
  const { session, hasTable, target } = own;
  const step = useImportPart(session, (state) => state.step);
  const attempt = useImportPart(session, (state) => state.attempt);
  const shape = useImportPart(session, shapeOf);
  const isSending = useImportPart(session, ({ sending }) => sending?.status === "running");
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, own.attach, ref), [own, ref]);
  const { enter, leave } = useFocusReturn(root, shape, target);

  useLayoutEffect(() => own.give(options));
  useLayoutEffect(
    () => own.follow({ fields, savedMatch, step: givenStep, timeZone, disabled, locale, t }),
    [own, fields, savedMatch, givenStep, timeZone, disabled, locale, t],
  );

  const shown = useRef({ step, attempt });
  const used = useRef<RereadControl>(undefined);
  const [returnTo] = useState(() => (control: RereadControl) => {
    used.current = control;
  });
  const moveFocus = useEffectEvent((next: { step: ImportStep; attempt: number }) => {
    const last = shown.current;
    shown.current = next;
    const find = (part: string) =>
      root.current!.querySelector<HTMLElement>(`.culmen-data-import__${part}`);
    if (next.attempt !== last.attempt) find("missing")?.focus();
    else if (next.step !== last.step) {
      const control = next.step === "match" && used.current && find(`${used.current} select`);
      (control || find("step-title"))?.focus();
    }
  });
  useLayoutEffect(() => moveFocus({ step, attempt }), [step, attempt]);
  useEffect(() => {
    if (step === "match") loadRowsSoon();
  }, [step]);

  const silence = useRef(() => {});
  const speak = useEffectEvent(() => {
    const said = own.speak(session.read(), t, list !== undefined);
    if (said)
      silence.current = announce(said.text, {
        priority: said.priority,
        ...(root.current && { from: root.current, topic: root.current }),
      });
  });
  useEffect(() => {
    const stop = session.subscribe(() => speak());
    const disconnect = session.connect();
    speak();
    return () => {
      stop();
      disconnect();
      silence.current();
    };
  }, [session]);
  const sayEnded = useEffectEvent((ended: readonly Job[]) => {
    announce(describeEnded(ended, jobText), {
      priority: "next",
      ...(root.current && { from: root.current }),
    });
  });
  useEffect(() => {
    if (!list) return;
    const stops = [list.guard(), list.tell((ended) => sayEnded(ended))];
    return () => {
      for (const stop of stops) stop();
    };
  }, [list]);
  const holdsPage = isSending && list === undefined;
  useEffect(() => {
    if (!holdsPage) return;
    addEventListener("beforeunload", stopLeaving);
    return () => removeEventListener("beforeunload", stopLeaving);
  }, [holdsPage]);
  useEffect(
    () => operator && session.offer(operator, { ...(actionNoun && { noun: actionNoun }) }),
    [session, operator, actionNoun],
  );

  const shownSteps: readonly ImportStep[] = hasTable ? steps.slice(1) : steps;
  const current = shownSteps.indexOf(step);
  const goBackTo = (index: number) => {
    const wanted = shownSteps[index]!;
    while (session.read().step !== wanted) {
      const from = session.read().step;
      session.back();
      if (session.read().step === from) return;
    }
  };

  return (
    <section
      aria-label={label}
      {...rest}
      ref={attach}
      className={classes("culmen-data-import", className)}
      data-step={step}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        enter(event);
        if (!event.target.matches(".culmen-data-import__step-title")) used.current = undefined;
        onFocus?.(event);
      }}
      onBlur={(event) => {
        leave();
        onBlur?.(event);
      }}
    >
      <ViewProvider
        value={{
          session,
          fields,
          limits,
          t,
          locale,
          isDisabled: disabled,
          hasTable,
          hasList: list !== undefined,
          returnTo,
        }}
      >
        <Stepper
          className="culmen-data-import__steps"
          steps={shownSteps.map((name, index) => ({
            label: t(importStepTexts[name]),
            reachable: !disabled && step !== "result" && index < current,
          }))}
          current={current}
          onCurrentChange={goBackTo}
        />
        <Heading
          key={step}
          className="culmen-data-import__step-title"
          level={headingLevel}
          size="md"
          tabIndex={-1}
        >
          {t(importStepTexts[step])}
        </Heading>
        {step === "file" && <FileStep />}
        {step === "match" && <MatchStep />}
        {step === "fix" && <FixStep />}
        {step === "result" && <ResultStep />}
      </ViewProvider>
    </section>
  );
}
