import {
  createEffect,
  createMemo,
  deep,
  Match,
  merge,
  omit,
  onSettled,
  Show,
  snapshot,
  Switch,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, type SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import {
  createImportSession,
  createImportSpeech,
  importStepTexts,
  importTexts,
  type ImportField,
  type ImportOptions,
  type ImportSession,
  type ImportSessionOptions,
  type ImportStep,
} from "@culmen/core/engines/import";
import { describeEnded, jobTexts } from "@culmen/core/engines/jobs";
import type spec from "@culmen/core/specs/data-import";
import { callHandler } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { Heading, type HeadingLevel } from "../heading/heading.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Stepper } from "../stepper/stepper.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { View, type RereadControl } from "./context.ts";
import { FileStep } from "./file-step.tsx";
import { FixStep, loadRowsSoon } from "./fix-step.tsx";
import { MatchStep } from "./match-step.tsx";
import { ResultStep } from "./result-step.tsx";

type DataImportSpecProps = SpecProps<typeof spec>;

export interface DataImportProps<F extends readonly ImportField[] = readonly ImportField[]>
  extends
    DataImportSpecProps,
    ImportOptions<F>,
    Omit<
      JSX.HTMLAttributes<HTMLElement>,
      keyof DataImportSpecProps | keyof ImportOptions | "children"
    > {
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  headingLevel?: HeadingLevel | undefined;
}

const sessionProps = [
  "label",
  "fields",
  "onImport",
  "check",
  "onDone",
  "table",
  "limits",
  "batch",
  "savedMatch",
  "onMatchChange",
  "step",
  "defaultStep",
  "onStepChange",
  "list",
  "timeZone",
] as const satisfies readonly (keyof ImportOptions)[];

const steps = ["file", "match", "fix", "result"] as const satisfies readonly ImportStep[];

const stopLeaving = (event: Event) => event.preventDefault();

export function DataImport<const F extends readonly ImportField[]>(props: DataImportProps<F>) {
  const { t, locale } = useMessages(importTexts);
  const jobs = useMessages(jobTexts);
  const merged = merge({ disabled: false, headingLevel: 2 } as const, props);
  const rest = omit(
    merged,
    ...sessionProps,
    "disabled",
    "operator",
    "actionNoun",
    "headingLevel",
    "class",
    "ref",
    "onFocusIn",
    "onFocusOut",
  );
  const given = merge(props, {
    get fields() {
      return snapshot(props.fields);
    },
    get table() {
      return snapshot(props.table);
    },
    get savedMatch() {
      return snapshot(props.savedMatch);
    },
    get locale() {
      return locale();
    },
    t,
  }) as unknown as ImportSessionOptions;
  const session = untrack(() => createImportSession(() => given)) as ImportSession;
  const state = createStoreSignal(session.subscribe, session.read);
  const hasTable = untrack(() => props.table !== undefined);
  const list = () => props.list;
  let root!: HTMLElement;
  let heading: HTMLElement | undefined;
  let used: RereadControl | undefined;

  const step = createMemo(() => state().step);
  const shownSteps = hasTable ? steps.slice(1) : steps;
  const alert = () => root.querySelector<HTMLElement>(".culmen-data-import__missing");
  const { enter, leave } = createFocusReturn(
    () => root,
    state,
    () => alert()?.querySelector<HTMLElement>("button") ?? heading!,
  );

  createEffect(
    () => {
      t("dataImport.continue");
      return [
        locale(),
        deep(props.fields),
        props.savedMatch && deep(props.savedMatch),
        props.step,
        props.timeZone,
        merged.disabled,
      ];
    },
    () => untrack(() => session.follow()),
    { defer: true },
  );
  let silence: (() => void) | undefined;
  onSettled(() => {
    const disconnect = untrack(() => session.connect());
    return () => {
      disconnect();
      silence?.();
    };
  });

  let last = untrack(() => ({ step: state().step, attempt: state().attempt }));
  createEffect(
    () => ({ step: state().step, attempt: state().attempt }),
    (next) => {
      const { step: lastStep, attempt } = last;
      last = next;
      if (next.step === "match") loadRowsSoon();
      if (next.attempt !== attempt) alert()?.focus();
      else if (next.step !== lastStep) {
        const control =
          next.step === "match" && used
            ? root.querySelector<HTMLElement>(`.culmen-data-import__${used} select`)
            : undefined;
        (control ?? heading)?.focus();
      }
    },
  );

  const speak = createImportSpeech();
  createEffect(
    () => ({ next: state(), isInList: list() !== undefined }),
    ({ next, isInList }) => {
      const said = speak(next, t, isInList);
      if (said) silence = announce(said.text, { priority: said.priority, from: root, topic: root });
    },
  );
  createEffect(list, (jobList) => {
    if (!jobList) return;
    const stops = [
      jobList.guard(),
      jobList.tell((ended) =>
        announce(describeEnded(ended, jobs.t), { priority: "next", from: root }),
      ),
    ];
    return () => stops.forEach((stop) => stop());
  });
  createEffect(
    () => list() === undefined && state().sending?.status === "running",
    (isSending) => {
      if (!isSending) return;
      addEventListener("beforeunload", stopLeaving);
      return () => removeEventListener("beforeunload", stopLeaving);
    },
  );
  createEffect(
    () => ({ operator: merged.operator, noun: merged.actionNoun }),
    ({ operator, noun }) => operator && session.offer(operator, { ...(noun && { noun }) }),
  );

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
      aria-label={merged.label}
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-data-import", merged.class]}
      data-step={step()}
      onFocusIn={(event) => {
        enter(event);
        if (event.target !== heading) used = undefined;
        callHandler(merged.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        leave();
        callHandler(merged.onFocusOut, event);
      }}
    >
      <View
        value={{
          session,
          state,
          t,
          locale,
          fields: () => props.fields,
          limits: () => props.limits,
          isDisabled: () => merged.disabled,
          hasTable: () => hasTable,
          hasList: () => list() !== undefined,
          returnTo: (control) => (used = control),
        }}
      >
        <Stepper
          class="culmen-data-import__steps"
          steps={shownSteps.map((name) => ({
            label: t(importStepTexts[name]),
            reachable:
              !merged.disabled &&
              step() !== "result" &&
              shownSteps.indexOf(name) < shownSteps.indexOf(step()),
          }))}
          current={shownSteps.indexOf(step())}
          onCurrentChange={goBackTo}
        />
        <Show when={step()} keyed>
          {(name) => (
            <Heading
              class="culmen-data-import__step-title"
              level={merged.headingLevel}
              size="md"
              tabindex="-1"
              ref={(element: HTMLElement) => (heading = element)}
            >
              {t(importStepTexts[name])}
            </Heading>
          )}
        </Show>
        <Switch>
          <Match when={step() === "file"}>
            <FileStep />
          </Match>
          <Match when={step() === "match"}>
            <MatchStep />
          </Match>
          <Match when={step() === "fix"}>
            <FixStep />
          </Match>
          <Match when={step() === "result"}>
            <ResultStep />
          </Match>
        </Switch>
      </View>
    </section>
  );
}
