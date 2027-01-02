import {
  createEffect,
  createMemo,
  createSignal,
  deep,
  createUniqueId,
  flush,
  For,
  merge,
  omit,
  onSettled,
  Show,
  snapshot,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, keepEqual, type SpecProps } from "@culmen/core";
import {
  enteredBefore,
  focusedName,
  focusField,
  keepPress,
  refusalsIn,
  sendsOnEnter,
  isComposingKey,
} from "@culmen/core/controls";
import type { Operator } from "@culmen/core/engines/bridge";
import {
  createFormPresence,
  createFormSession,
  fieldText,
  formTexts,
  type Field,
  type FormOptions,
  type FormPlace,
  type FormSession,
  type FormSessionOptions,
  type FormState,
  type ListField,
} from "@culmen/core/engines/form";
import { nobody, type SharedPeople } from "@culmen/core/engines/together";
import type spec from "@culmen/core/specs/form";
import { Alert } from "../alert/alert.tsx";
import { Button, type ButtonProps } from "../button/button.tsx";
import { callHandler } from "../change.ts";
import { DescriptionList } from "../description-list/description-list.tsx";
import { ErrorSummary } from "../error-summary/error-summary.tsx";
import { Heading, type HeadingLevel } from "../heading/heading.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice, createSpeaker } from "../speaker.ts";
import { Stepper } from "../stepper/stepper.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import {
  controlOf,
  partId,
  useForm,
  ViewProvider,
  type DrawControl,
  type FormView,
} from "./context.ts";
import type { FormControls } from "./form-control.ts";
import { FormField } from "./form-field.tsx";

type FormSpecProps = SpecProps<typeof spec>;

export type { FormPlace };

interface FormBaseProps<F extends readonly Field[]>
  extends
    FormSpecProps,
    FormOptions<F>,
    Omit<
      JSX.FormHTMLAttributes<HTMLFormElement>,
      keyof FormSpecProps | keyof FormOptions | "children" | "onSubmit" | "title"
    > {
  controls?: FormControls<F> | undefined;
  summary?: boolean;
  headingLevel?: HeadingLevel;
  submitLabel?: string | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  people?: SharedPeople<FormPlace> | undefined;
}

export interface FormRootProps<
  F extends readonly Field[] = readonly Field[],
> extends FormBaseProps<F> {
  children: JSX.Element;
}

export interface FormProps<F extends readonly Field[] = readonly Field[]> extends FormBaseProps<F> {
  title?: string | undefined;
  description?: string | undefined;
}

export interface FormFieldsProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  names?: readonly string[];
}

export type FormPartProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;

export type FormActionsProps = JSX.HTMLAttributes<HTMLDivElement>;

export interface FormButtonProps extends Omit<ButtonProps, "children" | "type"> {
  children?: JSX.Element;
}

export type FormStatusProps = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "children">;

const sessionProps = [
  "fields",
  "values",
  "defaultValues",
  "onValuesChange",
  "onSave",
  "check",
  "errors",
  "saveOn",
  "steps",
  "step",
  "defaultStep",
  "onStepChange",
  "showErrors",
  "disabled",
  "onDirtyChange",
] as const satisfies readonly (keyof FormOptions | "disabled")[];

const below = (level: HeadingLevel) => Math.min(level + 1, 6) as HeadingLevel;

const urgent = () => ({ priority: "now" }) as const;

const stopLeaving = (event: Event) => event.preventDefault();

function Frame<const F extends readonly Field[]>(props: FormProps<F> & { children: JSX.Element }) {
  const { t, locale } = useMessages(formTexts);
  const merged = merge({ disabled: false, summary: true, headingLevel: 2 } as const, props);
  const rest = omit(
    merged,
    ...sessionProps,
    "controls",
    "summary",
    "headingLevel",
    "submitLabel",
    "operator",
    "actionNoun",
    "people",
    "title",
    "description",
    "children",
    "class",
    "ref",
    "onReset",
    "onKeyDown",
  );
  const id = createUniqueId();
  const optionsFrom = (plain: (value: object) => object) =>
    ({
      ...Object.fromEntries(
        sessionProps.map((name) => {
          const value = merged[name];
          return [name, typeof value === "object" && value !== null ? plain(value) : value];
        }),
      ),
      locale: locale(),
      t,
    }) as unknown as FormSessionOptions;
  const session = untrack(() =>
    createFormSession(() => untrack(() => optionsFrom((value) => snapshot(value)))),
  ) as FormSession;
  const state = createStoreSignal(session.subscribe, session.read);
  const [isReady, setIsReady] = createSignal(false);
  const [resets, setResets] = createSignal(0);
  const [errorsGiven, setErrorsGiven] = createSignal(0);
  let form!: HTMLFormElement;
  let entered: ReturnType<typeof enteredBefore> | undefined;

  const summary = createMemo<{ since: number; isShown: boolean }>((last) => {
    const since = state().attempt + errorsGiven();
    return {
      since,
      isShown: state().problems.length > 0 && (!last || last.isShown || since !== last.since),
    };
  });

  let given = untrack(() => optionsFrom((value) => snapshot(value)).errors);
  createEffect(
    () => {
      t("form.saved");
      return optionsFrom((value) => deep(value));
    },
    (next) => {
      session.follow(next);
      const errors = keepEqual(given, next.errors);
      if (errors === given) return;
      given = errors;
      setErrorsGiven((count) => count + 1);
    },
  );
  onSettled(() => {
    setIsReady(true);
    if (entered && !merged.disabled) {
      const names = session
        .read()
        .fields.filter(({ inputName }) => document.getElementById(partId(id, inputName)))
        .map(({ key }) => key);
      session.adopt(entered.data, names, entered.unreadable, {
        drawnByApp: Object.keys(view.controls()).filter((name) => controlOf(view, name)),
        focused: entered.focused,
      });
    }
    return session.connect();
  });

  const focusPart = (inputName: string) => focusField(form, partId(id, inputName));
  let shown = untrack(() => ({ attempt: state().attempt, step: state().step }));
  createEffect(
    () => ({ attempt: state().attempt, step: state().step }),
    (next) => {
      const last = shown;
      shown = next;
      if (next.attempt !== last.attempt) {
        const [first] = session.read().problems;
        if (!first) return;
        const list = form.querySelector<HTMLElement>(".culmen-form__summary");
        if (list) return list.focus();
        const before = document.activeElement;
        focusPart(first.field!);
        if (document.activeElement === before)
          announce(first.message, { priority: "now", from: form });
      } else if (next.step !== last.step)
        form.querySelector<HTMLElement>(".culmen-form__step-title")?.focus();
    },
  );
  createEffect(
    () => state().isDirty,
    (isDirty) => {
      if (!isDirty) return;
      addEventListener("beforeunload", stopLeaving);
      return () => removeEventListener("beforeunload", stopLeaving);
    },
  );
  createEffect(
    () => ({ operator: merged.operator, noun: merged.actionNoun, title: merged.title }),
    ({ operator, noun, title }) =>
      operator && session.offer(operator, { ...(noun && { noun }), ...(title && { title }) }),
  );

  const [there, setThere] = createSignal(nobody);
  const fieldAt = (partOf: string) =>
    session.read().fields.find(({ inputName }) => partId(id, inputName) === partOf)?.key;
  createEffect(
    () => props.people && createFormPresence(props.people, fieldAt),
    (presence) => {
      if (!presence) {
        setThere(nobody);
        return;
      }
      const read = () => setThere(presence.read());
      const stops = [presence.follow(form), presence.subscribe(read)];
      read();
      return () => {
        for (const stop of stops) stop();
      };
    },
  );

  const view: FormView = {
    id,
    there,
    session,
    state,
    t,
    locale,
    resets,
    rowLabel: ({ rowLabel }, index) =>
      t("form.row", { name: rowLabel ?? t("form.entry"), number: index + 1 }),
    controls: () => (merged.controls ?? {}) as Readonly<Record<string, DrawControl | undefined>>,
    isDisabled: () => merged.disabled,
    isReady: () => isReady() || (merged.action !== undefined && !merged.steps?.length),
    savesOnChange: () => merged.saveOn === "change",
    showsSummary: () => merged.summary && summary().isShown,
    stepLevel: () => (merged.title ? below(merged.headingLevel) : merged.headingLevel),
    submitLabel: () => merged.submitLabel,
    focusField: focusPart,
  };

  return (
    <form
      {...(merged.title ? { "aria-labelledby": `${id}-title` } : {})}
      {...rest}
      ref={[
        merged.ref,
        (element: HTMLFormElement) => {
          form = element;
          if (element.elements.length > 0) entered = enteredBefore(element);
        },
      ]}
      class={["culmen-form", merged.class]}
      novalidate={isReady()}
      onSubmit={(event) => {
        event.preventDefault();
        flush();
        session.refuse(refusalsIn(form, session.read().fields, (name) => partId(id, name)));
        session.submit(focusedName(form));
      }}
      onReset={(event) => {
        callHandler(merged.onReset, event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        session.reset();
        setResets((count) => count + 1);
      }}
      onKeyDown={(event) => {
        callHandler(merged.onKeyDown, event);
        if (
          event.key !== "Enter" ||
          event.defaultPrevented ||
          isComposingKey(event) ||
          event.repeat
        )
          return;
        if (merged.saveOn !== "change" || !sendsOnEnter(event.target, form)) return;
        event.preventDefault();
        form.requestSubmit();
      }}
    >
      <ViewProvider value={view}>{merged.children}</ViewProvider>
    </form>
  );
}

function Root<const F extends readonly Field[]>(props: FormRootProps<F>) {
  return <Frame {...props} />;
}

function Steps(props: FormPartProps) {
  const { session, state, stepLevel } = useForm();
  const rest = omit(props, "class");
  const steps = createMemo(() => state().steps);
  const wrong = createMemo(
    () =>
      new Set(
        state()
          .fields.filter(
            ({ error, rows }) =>
              error !== undefined || rows?.some((row) => row.fields.some((one) => one.error)),
          )
          .map(({ field }) => field.name),
      ),
  );
  return (
    <Show when={steps().length > 0}>
      <div {...rest} class={["culmen-form__steps", props.class]}>
        <Stepper
          steps={steps().map(({ label, names }) => ({
            label,
            invalid: names.some((name) => wrong().has(name)),
          }))}
          current={state().step}
          onCurrentChange={(step) => session.goTo(step)}
        />
        <Heading
          class="culmen-form__step-title"
          level={stepLevel()}
          size={stepLevel() < 3 ? "lg" : "md"}
          tabindex="-1"
        >
          {steps()[state().step]?.title}
        </Heading>
      </div>
    </Show>
  );
}

function Problems(props: FormPartProps) {
  const { id, state, showsSummary, t, rowLabel } = useForm();
  const rest = omit(props, "class");
  const alerts = createMemo(() => state().alerts);
  const conflict = createMemo(() => state().conflict);
  const labels = createMemo(
    () =>
      new Map(
        state().fields.flatMap(({ inputName, field, rows = [] }) => [
          [inputName, field.label] as const,
          ...rows.flatMap((row, index) =>
            row.fields.map(
              (cell) =>
                [
                  cell.inputName,
                  t("form.cell", {
                    row: rowLabel(field as ListField, index),
                    label: cell.field.label,
                  }),
                ] as const,
            ),
          ),
        ]),
      ),
  );
  return (
    <Show when={showsSummary() || alerts().length > 0 || conflict()}>
      <div {...rest} class={["culmen-form__problems", props.class]}>
        <Show when={conflict()}>
          {(held) => (
            <Alert
              variant="warning"
              role="alert"
              ref={createNotice(urgent)}
              title={held().by ? t("form.conflictBy", { by: held().by! }) : t("form.conflict")}
            />
          )}
        </Show>
        <For each={alerts()}>
          {(message) => (
            <Alert variant="danger" role="alert" ref={createNotice(urgent)} title={message} />
          )}
        </For>
        <Show when={showsSummary()}>
          <ErrorSummary
            class="culmen-form__summary"
            autoFocus={false}
            errors={state().problems.map(({ field = "", message }) => ({
              field: partId(id, field),
              message: t("form.problemAt", { label: labels().get(field) ?? "", problem: message }),
            }))}
          />
        </Show>
      </div>
    </Show>
  );
}

function Review() {
  const { session, state, stepLevel, t, locale, isDisabled } = useForm();
  const parts = createMemo(() =>
    state().steps.flatMap(({ label, names, isReview }, index) =>
      isReview || names.length === 0 ? [] : [{ label, names, index }],
    ),
  );
  const read = (name: string) => {
    const { fields, values } = state();
    const field = fields.find(({ key }) => key === name)?.field;
    return {
      term: field?.label,
      answer:
        (field && Object.hasOwn(values, name) && fieldText(field, values[name], locale(), t)) ||
        t("form.empty"),
    };
  };
  return (
    <For each={parts()} keyed={({ index }) => index}>
      {(part) => (
        <section class="culmen-form__answers">
          <div class="culmen-form__answers-header">
            <Heading level={below(stepLevel())} size="sm">
              {part().label}
            </Heading>
            <Button
              variant="ghost"
              size="sm"
              aria-label={t("form.changeStep", { step: part().label })}
              disabled={isDisabled()}
              onClick={() => session.goTo(part().index)}
            >
              {t("form.change")}
            </Button>
          </div>
          <DescriptionList.Root>
            <For each={part().names}>
              {(name) => (
                <DescriptionList.Item term={read(name).term}>
                  {read(name).answer}
                </DescriptionList.Item>
              )}
            </For>
          </DescriptionList.Root>
        </section>
      )}
    </For>
  );
}

function Fields(props: FormFieldsProps) {
  const { state } = useForm();
  const rest = omit(props, "names", "class");
  const step = createMemo(() => state().steps[state().step]);
  const names = createMemo<readonly string[]>((last) => {
    const all = step()?.names ?? state().fields.map(({ key }) => key);
    return keepEqual(
      last,
      all.filter((name) => props.names?.includes(name) ?? true),
    );
  });
  return (
    <div {...rest} class={["culmen-form__fields", props.class]}>
      <Show
        when={step()?.isReview}
        fallback={<For each={names()}>{(name) => <FormField name={name} />}</For>}
      >
        <Review />
      </Show>
    </div>
  );
}

function Actions(props: FormActionsProps) {
  const { state, savesOnChange } = useForm();
  const rest = omit(props, "class", "children");
  return (
    <div {...rest} class={["culmen-form__actions", props.class]}>
      <Show
        when={props.children !== undefined}
        fallback={
          <>
            <Back />
            <Show when={!savesOnChange() || !state().isLastStep}>
              <Submit />
            </Show>
            <Status />
          </>
        }
      >
        {props.children}
      </Show>
    </div>
  );
}

const press = (props: FormButtonProps) => (event: PointerEvent) => {
  callHandler(props.onPointerDown, event);
  keepPress(event);
};

function Back(props: FormButtonProps) {
  const { session, state, t, isDisabled } = useForm();
  const rest = omit(props, "children");
  return (
    <Show when={state().step > 0}>
      <Button
        variant="outline"
        {...rest}
        disabled={props.disabled || isDisabled()}
        onPointerDown={press(props)}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) session.back();
        }}
      >
        {props.children ?? t("form.back")}
      </Button>
    </Show>
  );
}

function Submit(props: FormButtonProps) {
  const { state, t, isDisabled, isReady, savesOnChange, submitLabel } = useForm();
  const rest = omit(props, "children", "class");
  return (
    <Button
      {...rest}
      type="submit"
      class={["culmen-form__submit", props.class]}
      loading={props.loading || (state().status === "running" && !savesOnChange())}
      disabled={props.disabled || isDisabled() || !isReady()}
      onPointerDown={press(props)}
    >
      {props.children ??
        (state().isLastStep ? (submitLabel() ?? t("form.submit")) : t("form.continue"))}
    </Button>
  );
}

function Status(props: FormStatusProps) {
  const { state, t, savesOnChange } = useForm();
  const { locale } = useMessages(formTexts);
  const rest = omit(props, "class");
  const words = (): Record<FormState["status"], string> => ({
    idle: "",
    waiting: t("form.waiting", {
      fields: new Intl.ListFormat(locale(), { type: "conjunction" }).format(state().missing),
    }),
    running: savesOnChange() ? t("form.saving") : "",
    done: t("form.saved"),
    failed: t("form.notSaved"),
  });
  let hasSaidWaiting = false;
  const speech = () => {
    const { status, alerts, conflict, problems } = state();
    const wasSaid = hasSaidWaiting;
    if (status !== "running") hasSaidWaiting = status === "waiting";
    if (status === "running" || (status === "waiting" && wasSaid)) return undefined;
    if (status !== "failed") return words()[status];
    if (alerts.length > 0 || conflict || !savesOnChange()) return undefined;
    return [words().failed, problems[0]?.message].filter(Boolean).join(". ");
  };
  return (
    <span
      {...rest}
      class={["culmen-form__status", props.class]}
      role="status"
      data-status={state().status}
      ref={createSpeaker(
        () => ({ priority: state().status === "failed" ? "now" : "next" }),
        speech,
      )}
    >
      {words()[state().status]}
    </span>
  );
}

function WholeForm<const F extends readonly Field[]>(props: FormProps<F>) {
  return (
    <Frame {...props}>
      <Head title={props.title} description={props.description} level={props.headingLevel ?? 2} />
      <Steps />
      <Problems />
      <Fields />
      <Actions />
    </Frame>
  );
}

function Head(props: {
  title: string | undefined;
  description: string | undefined;
  level: HeadingLevel;
}) {
  const { id } = useForm();
  return (
    <Show when={props.title || props.description}>
      <div class="culmen-form__header">
        <Show when={props.title}>
          <Heading id={`${id}-title`} level={props.level} size="lg">
            {props.title}
          </Heading>
        </Show>
        <Show when={props.description}>
          <p class="culmen-form__description">{props.description}</p>
        </Show>
      </div>
    </Show>
  );
}

export const Form = Object.assign(WholeForm, {
  Root,
  Steps,
  Problems,
  Fields,
  Actions,
  Back,
  Submit,
  Status,
});
