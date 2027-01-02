"use client";

import { announce, type RegionOptions } from "@culmen/core";
import {
  enteredBefore,
  focusedName,
  focusField,
  keepPress,
  refusalsIn,
  sendsOnEnter,
  isComposingKey,
} from "@culmen/core/controls";
import {
  createFormPresence,
  fieldText,
  formTexts,
  type Field,
  type FormSessionOptions,
  type FormState,
  type ListField,
} from "@culmen/core/engines/form";
import { nobody } from "@culmen/core/engines/together";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { WholeAlert as Alert } from "../alert/alert.tsx";
import type { AlertProps } from "../alert/types.ts";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Item, Root as DescriptionList } from "../description-list/description-list.tsx";
import { ErrorSummary } from "../error-summary/error-summary.tsx";
import { Heading } from "../heading/heading.tsx";
import type { HeadingLevel } from "../heading/types.ts";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useNotice, useSpeaker } from "../speak.ts";
import { Stepper } from "../stepper/stepper.tsx";
import {
  controlOf,
  ControlsProvider,
  createOwnForm,
  partId,
  SummaryShownProvider,
  ThereProvider,
  useForm,
  useFormPart,
  useSummaryShown,
  ViewProvider,
  type DrawControls,
  type FormView,
} from "./context.ts";
import { FormFields } from "./form-field.tsx";
import type {
  FormActionsProps,
  FormButtonProps,
  FormFieldsProps,
  FormPartProps,
  FormProps,
  FormRootProps,
  FormStatusProps,
} from "./types.ts";

const below = (level: HeadingLevel) => Math.min(level + 1, 6) as HeadingLevel;

const neverChanges = () => () => undefined;

const readNobody = () => nobody;

const stopLeaving = (event: Event) => event.preventDefault();

function Frame<const F extends readonly Field[]>({
  disabled = false,
  summary = true,
  headingLevel = 2,
  fields,
  values,
  defaultValues,
  onValuesChange,
  onSave,
  check,
  errors,
  saveOn,
  steps,
  step,
  defaultStep,
  onStepChange,
  showErrors,
  onDirtyChange,
  controls,
  submitLabel,
  operator,
  actionNoun,
  people,
  title,
  children,
  className,
  ref,
  onReset,
  onKeyDown,
  ...rest
}: Omit<FormProps<F>, "description"> & { children: ReactNode }) {
  const { t, locale } = useMessages(formTexts);
  const id = useId();
  const drawn = (controls ?? noControls) as DrawControls;
  const options = {
    fields,
    values,
    defaultValues,
    onValuesChange,
    onSave,
    check,
    errors,
    saveOn,
    steps,
    step,
    defaultStep,
    onStepChange,
    showErrors,
    disabled,
    onDirtyChange,
    locale,
    t,
  } as unknown as FormSessionOptions;
  const [own] = useState(() => createOwnForm(options));
  const { session, isSummaryShown } = own;
  const attempt = useFormPart(session, (state) => state.attempt);
  const openStep = useFormPart(session, (state) => state.step);
  const isDirty = useFormPart(session, (state) => state.isDirty);
  const isShown = useSyncExternalStore(session.subscribe, isSummaryShown, isSummaryShown);
  const [resets, setResets] = useState(0);
  const isReady = useHydrated();
  const [wasServed] = useState(!isReady);
  const form = useRef<HTMLFormElement>(null);
  const attach = useMemo(() => mergeRefs(form, ref), [ref]);
  const focusPart = (inputName: string) => focusField(form.current!, partId(id, inputName));

  useLayoutEffect(() => own.give(options));

  useLayoutEffect(
    () =>
      own.follow({
        fields,
        values,
        errors,
        saveOn,
        steps,
        step,
        showErrors,
        disabled,
        locale,
        t,
      } as unknown as FormSessionOptions),
    [own, fields, values, errors, saveOn, steps, step, showErrors, disabled, locale, t],
  );

  const adopt = useEffectEvent(() => {
    if (disabled) return;
    const { data, unreadable, focused: focusedInput } = enteredBefore(form.current!);
    const names = session
      .read()
      .fields.filter(({ inputName }) => document.getElementById(partId(id, inputName)))
      .map(({ key }) => key);
    session.adopt(data, names, unreadable, {
      drawnByApp: Object.keys(drawn).filter((name) => controlOf(drawn, name)),
      focused: focusedInput,
    });
  });
  const hasAdopted = useRef(!wasServed);
  useLayoutEffect(() => {
    if (hasAdopted.current) return;
    hasAdopted.current = true;
    adopt();
  }, []);
  useEffect(() => session.connect(), [session]);

  const focused = useRef({ attempt, openStep });
  const moveFocus = useEffectEvent((next: { attempt: number; openStep: number }) => {
    const last = focused.current;
    focused.current = next;
    const root = form.current!;
    if (next.attempt !== last.attempt) {
      const [first] = session.read().problems;
      if (!first) return;
      const list = root.querySelector<HTMLElement>(".culmen-form__summary");
      if (list) return list.focus();
      const before = document.activeElement;
      focusPart(first.field!);
      if (document.activeElement === before)
        announce(first.message, { priority: "now", from: root });
    } else if (next.openStep !== last.openStep)
      root.querySelector<HTMLElement>(".culmen-form__step-title")?.focus();
  });
  useLayoutEffect(() => moveFocus({ attempt, openStep }), [attempt, openStep]);

  useEffect(() => {
    if (!isDirty) return;
    addEventListener("beforeunload", stopLeaving);
    return () => removeEventListener("beforeunload", stopLeaving);
  }, [isDirty]);
  useEffect(
    () =>
      operator &&
      session.offer(operator, {
        ...(actionNoun && { noun: actionNoun }),
        ...(title && { title }),
      }),
    [session, operator, actionNoun, title],
  );

  const presence = useMemo(
    () =>
      people &&
      createFormPresence(
        people,
        (partOf) =>
          session.read().fields.find(({ inputName }) => partId(id, inputName) === partOf)?.key,
      ),
    [people, session, id],
  );
  const there = useSyncExternalStore(
    presence ? presence.subscribe : neverChanges,
    presence ? presence.read : readNobody,
    readNobody,
  );
  useEffect(() => presence?.follow(form.current!), [presence]);

  const view: FormView = {
    id,
    session,
    t,
    locale,
    rowLabel: ({ rowLabel }, index) =>
      t("form.row", { name: rowLabel ?? t("form.entry"), number: index + 1 }),
    resets,
    isDisabled: disabled,
    savesOnChange: saveOn === "change",
    stepLevel: title ? below(headingLevel) : headingLevel,
    submitLabel,
    submitsAlone: rest.action !== undefined && !steps?.length,
    focusField: focusPart,
  };

  return (
    <form
      {...(title ? { "aria-labelledby": `${id}-title` } : {})}
      {...rest}
      ref={attach}
      className={classes("culmen-form", className)}
      noValidate={isReady}
      onSubmit={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        flushSync(() => {});
        const { fields: now } = session.read();
        session.refuse(refusalsIn(event.currentTarget, now, (name) => partId(id, name)));
        session.submit(focusedName(event.currentTarget));
      }}
      onReset={(event) => {
        onReset?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        event.preventDefault();
        session.reset();
        setResets((count) => count + 1);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const { key, target, currentTarget, defaultPrevented, repeat, nativeEvent } = event;
        if (key !== "Enter" || defaultPrevented || isComposingKey(nativeEvent) || repeat) return;
        if (saveOn !== "change" || !sendsOnEnter(target, currentTarget)) return;
        event.preventDefault();
        currentTarget.requestSubmit();
      }}
    >
      <ViewProvider value={view}>
        <ControlsProvider value={drawn}>
          <SummaryShownProvider value={summary && isShown}>
            <ThereProvider value={there}>{children}</ThereProvider>
          </SummaryShownProvider>
        </ControlsProvider>
      </ViewProvider>
    </form>
  );
}

const noControls: DrawControls = {};

export function Root<const F extends readonly Field[]>(props: FormRootProps<F>) {
  return <Frame {...props} />;
}

const wrongNames = ({ fields }: FormState) =>
  fields
    .filter(
      ({ error, rows }) =>
        error !== undefined || rows?.some((row) => row.fields.some((one) => one.error)),
    )
    .map(({ field }) => field.name);

export function Steps({ className, ...rest }: FormPartProps) {
  const { session, stepLevel } = useForm();
  const steps = useFormPart(session, (state) => state.steps);
  const step = useFormPart(session, (state) => state.step);
  const wrong = useFormPart(session, wrongNames);
  if (steps.length === 0) return null;
  return (
    <div {...rest} className={classes("culmen-form__steps", className)}>
      <Stepper
        steps={steps.map(({ label, names }) => ({
          label,
          invalid: names.some((name) => wrong.includes(name)),
        }))}
        current={step}
        onCurrentChange={(next) => session.goTo(next)}
      />
      <Heading
        className="culmen-form__step-title"
        level={stepLevel}
        size={stepLevel < 3 ? "lg" : "md"}
        tabIndex={-1}
      >
        {steps[step]?.title}
      </Heading>
    </div>
  );
}

const urgent = (): RegionOptions => ({ priority: "now" });

function UrgentAlert(props: Pick<AlertProps, "variant" | "title">) {
  const alert = useNotice<HTMLDivElement>(undefined, urgent);
  return <Alert {...props} role="alert" ref={alert} />;
}

const placedProblems = ({ problems, fields }: FormState) =>
  problems.map(({ field: name = "", message }) => {
    for (const { inputName, field, rows = [] } of fields) {
      if (inputName === name) return { name, message, label: field.label };
      for (const [index, row] of rows.entries()) {
        const cell = row.fields.find((one) => one.inputName === name);
        if (cell)
          return { name, message, label: cell.field.label, list: field as ListField, index };
      }
    }
    return { name, message, label: "" };
  });

function Summary() {
  const { id, session, t, rowLabel } = useForm();
  const problems = useFormPart(session, placedProblems);
  return (
    <ErrorSummary
      className="culmen-form__summary"
      autoFocus={false}
      errors={problems.map(({ name, message, label, list, index }) => ({
        field: partId(id, name),
        message: t("form.problemAt", {
          label: list ? t("form.cell", { row: rowLabel(list, index), label }) : label,
          problem: message,
        }),
      }))}
    />
  );
}

export function Problems({ className, ...rest }: FormPartProps) {
  const { session, t } = useForm();
  const showsSummary = useSummaryShown();
  const alerts = useFormPart(session, (state) => state.alerts);
  const conflict = useFormPart(session, (state) => state.conflict);
  if (!showsSummary && alerts.length === 0 && !conflict) return null;
  return (
    <div {...rest} className={classes("culmen-form__problems", className)}>
      {conflict && (
        <UrgentAlert
          variant="warning"
          title={conflict.by ? t("form.conflictBy", { by: conflict.by }) : t("form.conflict")}
        />
      )}
      {alerts.map((message, index) => (
        <UrgentAlert
          key={`${alerts.slice(0, index).filter((other) => other === message).length} ${message}`}
          variant="danger"
          title={message}
        />
      ))}
      {showsSummary && <Summary />}
    </div>
  );
}

const answered = ({ steps }: FormState) =>
  steps.flatMap(({ label, names, isReview }, index) =>
    isReview || names.length === 0 ? [] : [{ label, names, index }],
  );

function Review() {
  const { session, stepLevel, t, locale, isDisabled } = useForm();
  const parts = useFormPart(session, answered);
  const fields = useFormPart(session, (state) => state.fields.map(({ field }) => field));
  const values = useFormPart(session, (state) => state.values);
  return (
    <>
      {parts.map(({ label, names, index }) => (
        <section key={index} className="culmen-form__answers">
          <div className="culmen-form__answers-header">
            <Heading level={below(stepLevel)} size="sm">
              {label}
            </Heading>
            <Button
              variant="ghost"
              size="sm"
              aria-label={t("form.changeStep", { step: label })}
              disabled={isDisabled}
              onClick={() => session.goTo(index)}
            >
              {t("form.change")}
            </Button>
          </div>
          <DescriptionList>
            {fields
              .filter(({ name }) => names.includes(name))
              .map((field) => (
                <Item key={field.name} term={field.label}>
                  {(Object.hasOwn(values, field.name) &&
                    fieldText(field, values[field.name], locale, t)) ||
                    t("form.empty")}
                </Item>
              ))}
          </DescriptionList>
        </section>
      ))}
    </>
  );
}

const shownNames = ({ steps, step, fields }: FormState) =>
  steps[step]?.names ?? fields.map(({ key }) => key);

export function Fields({ names: asked, className, ...rest }: FormFieldsProps) {
  const { session } = useForm();
  const names = useFormPart(session, shownNames);
  const isReview = useFormPart(session, ({ steps, step }) => steps[step]?.isReview ?? false);
  return (
    <div {...rest} className={classes("culmen-form__fields", className)}>
      {isReview ? (
        <Review />
      ) : (
        <FormFields names={names.filter((name) => asked?.includes(name) ?? true)} />
      )}
    </div>
  );
}

export function Actions({ className, children, ...rest }: FormActionsProps) {
  const { session, savesOnChange } = useForm();
  const isLastStep = useFormPart(session, (state) => state.isLastStep);
  return (
    <div {...rest} className={classes("culmen-form__actions", className)}>
      {children === undefined ? (
        <>
          <Back />
          {(!savesOnChange || !isLastStep) && <Submit />}
          <Status />
        </>
      ) : (
        children
      )}
    </div>
  );
}

const press =
  (onPointerDown: FormButtonProps["onPointerDown"]): FormButtonProps["onPointerDown"] =>
  (event) => {
    onPointerDown?.(event);
    keepPress(event);
  };

export function Back({
  disabled = false,
  onClick,
  onPointerDown,
  children,
  ...rest
}: FormButtonProps) {
  const { session, t, isDisabled } = useForm();
  const step = useFormPart(session, (state) => state.step);
  if (step === 0) return null;
  return (
    <Button
      variant="outline"
      {...rest}
      disabled={disabled || isDisabled}
      onPointerDown={press(onPointerDown)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) session.back();
      }}
    >
      {children ?? t("form.back")}
    </Button>
  );
}

export function Submit({
  disabled = false,
  loading = false,
  className,
  children,
  onPointerDown,
  ...rest
}: FormButtonProps) {
  const { session, t, isDisabled, savesOnChange, submitLabel, submitsAlone } = useForm();
  const isReady = useHydrated();
  const isSaving = useFormPart(session, (state) => state.status === "running");
  const isLastStep = useFormPart(session, (state) => state.isLastStep);
  return (
    <Button
      {...rest}
      type="submit"
      className={classes("culmen-form__submit", className)}
      loading={loading || (isSaving && !savesOnChange)}
      disabled={disabled || isDisabled || !(isReady || submitsAlone)}
      onPointerDown={press(onPointerDown)}
    >
      {children ?? (isLastStep ? (submitLabel ?? t("form.submit")) : t("form.continue"))}
    </Button>
  );
}

export function Status({ className, ref, ...rest }: FormStatusProps) {
  const { session, t, locale, savesOnChange } = useForm();
  const status = useFormPart(session, (state) => state.status);
  const missing = useFormPart(session, (state) => state.missing);
  const words: Record<FormState["status"], string> = {
    idle: "",
    waiting: t("form.waiting", {
      fields: new Intl.ListFormat(locale, { type: "conjunction" }).format(missing),
    }),
    running: savesOnChange ? t("form.saving") : "",
    done: t("form.saved"),
    failed: t("form.notSaved"),
  };
  const hasSaidWaiting = useRef(false);
  const region = useSpeaker<HTMLSpanElement>(
    () => ({ priority: session.read().status === "failed" ? "now" : "next" }),
    () => {
      const now = session.read();
      const wasSaid = hasSaidWaiting.current;
      if (now.status !== "running") hasSaidWaiting.current = now.status === "waiting";
      if (now.status === "running" || (now.status === "waiting" && wasSaid)) return undefined;
      if (now.status !== "failed") return words[now.status];
      if (now.alerts.length > 0 || now.conflict || !savesOnChange) return undefined;
      return [words.failed, now.problems[0]?.message].filter(Boolean).join(". ");
    },
  );
  const attach = useMemo(() => mergeRefs(region, ref), [region, ref]);
  return (
    <span
      {...rest}
      ref={attach}
      className={classes("culmen-form__status", className)}
      role="status"
      data-status={status}
    >
      {words[status]}
    </span>
  );
}

interface HeadProps {
  title: string | undefined;
  description: string | undefined;
  level: HeadingLevel;
}

function Head({ title, description, level }: HeadProps) {
  const { id } = useForm();
  if (!title && !description) return null;
  return (
    <div className="culmen-form__header">
      {title && (
        <Heading id={`${id}-title`} level={level} size="lg">
          {title}
        </Heading>
      )}
      {description && <p className="culmen-form__description">{description}</p>}
    </div>
  );
}

export function WholeForm<const F extends readonly Field[]>({
  description,
  ...props
}: FormProps<F>) {
  return (
    <Frame {...props}>
      <Head title={props.title} description={description} level={props.headingLevel ?? 2} />
      <Steps />
      <Problems />
      <Fields />
      <Actions />
    </Frame>
  );
}
