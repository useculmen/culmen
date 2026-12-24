import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/calendar.css";
import "@culmen/css/card.css";
import "@culmen/css/change-review.css";
import "@culmen/css/date-range-picker.css";
import "@culmen/css/description-list.css";
import "@culmen/css/error-summary.css";
import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stepper.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import {
  answers,
  fields,
  problemWith,
  questions,
  questionsOf,
  steps,
  teams,
  type Answer,
} from "@culmen/conformance/samples/form";
import { blocks } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { isWaiting, type StagedChange } from "@culmen/core/engines/operate";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { DescriptionList } from "../description-list/index.ts";
import { ErrorSummary } from "../error-summary/error-summary.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stepper } from "../stepper/stepper.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";

const stack = { display: "grid", gap: "1.25rem" };

const actions = (children: ReactNode) => (
  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem" }}>{children}</div>
);

interface PageProps {
  current: number;
  title: string;
  onSubmit?: () => void;
  children: ReactNode;
}

function Page({ current, title, onSubmit, children }: PageProps) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 32rem)",
        justifyContent: "center",
        alignContent: "start",
        minBlockSize: "100dvh",
        padding: "clamp(1rem, 4vw, 2rem)",
        boxSizing: "border-box",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <form
        noValidate
        style={stack}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
      >
        <Stepper steps={steps} current={current} aria-label="Leave request" />
        <h1 style={{ margin: 0, fontSize: "var(--culmen-font-size-600)" }}>{title}</h1>
        {children}
      </form>
    </div>
  );
}

const page = (current: number, title: string, children: ReactNode) => (
  <Page current={current} title={title}>
    {children}
  </Page>
);

const meta = {
  title: "Blocks/Multi-step form",
  parameters: {
    screenshot: { width: 800, height: 900 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const FormFirstStep: Story = {
  render: () =>
    page(
      0,
      "Your details",
      <>
        <TextField label="Full name" name="name" autoComplete="name" required />
        <TextField
          label="Work email"
          type="email"
          name="email"
          autoComplete="email"
          description="We send the decision here."
          required
        />
        <NativeSelect label="Team" name="team" placeholder="Choose a team" items={teams} required />
        {actions(
          <>
            <span />
            <Button type="submit" endIcon="arrow-right">
              Continue
            </Button>
          </>,
        )}
      </>,
    ),
};

export const FormStepWithErrors: Story = {
  render: () =>
    page(
      1,
      "Dates",
      <>
        <ErrorSummary
          autoFocus={false}
          errors={[
            { field: "from", message: "Choose the first and last day of your leave" },
            { field: "cover", message: "Say who covers your work" },
          ]}
        />
        <DateRangePicker
          label="Leave dates"
          startName="from"
          endName="to"
          locale="en-US"
          today="2026-10-09"
          defaultMonth="2026-10"
          required
          invalid
          error="Choose the first and last day of your leave."
        />
        <TextArea
          label="Cover"
          name="cover"
          description="Who picks up your work while you are away?"
          required
          invalid
          error="Say who covers your work."
        />
        <FileUpload
          label="Supporting documents"
          description="Optional. PDF or image, up to 5 MB each."
          accept={[".pdf", "image/*"]}
          multiple
        />
        {actions(
          <>
            <Button type="button" variant="outline" startIcon="arrow-left">
              Back
            </Button>
            <Button type="submit" endIcon="arrow-right">
              Continue
            </Button>
          </>,
        )}
      </>,
    ),
};

export const FormReview: Story = {
  render: () =>
    page(
      2,
      "Check your answers",
      <>
        <Card.Root>
          <Card.Content>
            <DescriptionList.Root>
              <>
                {answers.map(([term, answer]) => (
                  <DescriptionList.Item key={term} term={term!}>
                    {answer}
                  </DescriptionList.Item>
                ))}
              </>
            </DescriptionList.Root>
          </Card.Content>
        </Card.Root>
        {actions(
          <>
            <Button type="button" variant="outline" startIcon="arrow-left">
              Back
            </Button>
            <Button type="submit">Send request</Button>
          </>,
        )}
      </>,
    ),
};

interface Request {
  text: string;
  answer: (ok: boolean) => void;
}

interface FormState {
  given: Record<Answer, string>;
  current: number;
  errors: readonly { field: string; message: string }[];
  sent: boolean;
  asked: readonly Request[];
  open: readonly StagedChange[];
}

const createRequestForm = () => {
  const listeners = new Set<() => void>();
  let state: FormState = {
    given: { name: "", email: "", team: "", firstDay: "", lastDay: "", cover: "" },
    current: 0,
    errors: [],
    sent: false,
    asked: [],
    open: [],
  };
  let operator: Operator | undefined;
  const set = (next: Partial<FormState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  const answer = (field: Answer, value: string) =>
    set({ given: { ...state.given, [field]: value } });
  const problems = (among: readonly Answer[]) =>
    among.flatMap((field) => {
      const message = problemWith(state.given, field);
      return message ? [{ field, message }] : [];
    });

  const ask = (text: string, signal: AbortSignal) => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    const request: Request = {
      text,
      answer: (ok) => {
        set({ asked: state.asked.filter((entry) => entry !== request) });
        resolve(ok);
      },
    };
    set({ asked: [...state.asked, request] });
    signal.addEventListener("abort", () => queueMicrotask(() => request.answer(false)), {
      once: true,
    });
    return promise;
  };

  const { readRequest, fillRequest, sendRequest } = blocks.form.actions;
  const stateOf = (field: Answer): AppState<string> => ({
    key: field,
    label: questions[field],
    read: () => state.given[field],
    write: (value) => answer(field, value),
  });

  return {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    answer,
    advance: () => {
      const { current } = state;
      const found = problems(current === 2 ? fields : questionsOf[current]!);
      set({ errors: found });
      if (found.length > 0) return;
      if (current === 2) set({ sent: true });
      else set({ current: current + 1 });
    },
    back: () => set({ errors: [], current: state.current - 1 }),
    keep: (ids: readonly string[]) => void operator!.changes.keep(ids),
    undo: (ids: readonly string[]) => void operator!.changes.undo(ids),
    connect: () => {
      const made = createOperator({
        allow: ({ confirm }, { signal }) => confirm === undefined || ask(confirm, signal),
      });
      const { changes, offer, destroy } = made;
      operator = made;
      changes.subscribe(() => set({ open: changes.changes().filter(isWaiting) }));
      offer({
        readRequest: defineAction(readRequest, () => ({
          answers: state.given,
          step: steps[state.current]!.label,
          missing: problems(fields).map(({ message }) => message),
          sent: state.sent,
        })),
        fillRequest: defineAction(
          {
            ...fillRequest,
            inputs: {
              ...fillRequest.inputs,
              team: { ...fillRequest.inputs.team, type: "option", options: teams },
            },
          },
          async (inputs, { change }) => {
            for (const field of fields) {
              const value = inputs[field];
              if (value !== undefined) await change(stateOf(field), value);
            }
            return { missing: problems(fields).map(({ message }) => message) };
          },
        ),
        sendRequest: defineAction(sendRequest, () => {
          const found = problems(fields);
          if (found.length > 0) throw new Error(found.map(({ message }) => message).join(". "));
          set({ sent: true });
        }),
      });
      connectWebMcp(made);
      return destroy;
    },
  };
};

type RequestForm = ReturnType<typeof createRequestForm>;

interface FormProps {
  form: RequestForm;
}

function useForm<T>({ subscribe, state }: RequestForm, read: (state: FormState) => T) {
  const snapshot = () => read(state());
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

function useAnswer(form: RequestForm, field: Answer) {
  const value = useForm(form, ({ given }) => given[field]);
  return {
    name: field,
    value,
    onValueChange: (next: string) => form.answer(field, next),
  };
}

function Asked({ form }: FormProps) {
  const request = useForm(form, ({ asked }) => asked[0]);
  if (!request) return null;
  return (
    <ApprovalRequest
      title={request.text}
      onApprove={() => request.answer(true)}
      onDeny={() => request.answer(false)}
    >
      An agent asks for this. Check the answers first.
    </ApprovalRequest>
  );
}

function Changes({ form }: FormProps) {
  const open = useForm(form, (state) => state.open);
  if (open.length === 0) return null;
  return <ChangeReview changes={open} onKeep={form.keep} onUndo={form.undo} />;
}

function Errors({ form }: FormProps) {
  const errors = useForm(form, (state) => state.errors);
  if (errors.length === 0) return null;
  return <ErrorSummary errors={errors} />;
}

function NameField({ form }: FormProps) {
  return (
    <TextField {...useAnswer(form, "name")} label={questions.name} autoComplete="name" required />
  );
}

function EmailField({ form }: FormProps) {
  return (
    <TextField
      {...useAnswer(form, "email")}
      label={questions.email}
      type="email"
      autoComplete="email"
      description="We send the decision here."
      required
    />
  );
}

function TeamField({ form }: FormProps) {
  return (
    <NativeSelect
      {...useAnswer(form, "team")}
      label={questions.team}
      placeholder="Choose a team"
      items={teams}
      required
    />
  );
}

function LeaveDates({ form }: FormProps) {
  const start = useForm(form, ({ given }) => given.firstDay);
  const end = useForm(form, ({ given }) => given.lastDay);
  return (
    <DateRangePicker
      label="Leave dates"
      startName="firstDay"
      endName="lastDay"
      locale="en-US"
      today="2026-10-09"
      defaultMonth="2026-10"
      value={start && end ? [start, end] : null}
      onValueChange={(value) => {
        form.answer("firstDay", value?.[0] ?? "");
        form.answer("lastDay", value?.[1] ?? "");
      }}
      required
    />
  );
}

function CoverField({ form }: FormProps) {
  return (
    <TextArea
      {...useAnswer(form, "cover")}
      label={questions.cover}
      description="Who picks up your work while you are away?"
      required
    />
  );
}

function Review({ form }: FormProps) {
  const given = useForm(form, (state) => state.given);
  return (
    <DescriptionList.Root>
      <>
        {fields.map((field) => (
          <DescriptionList.Item key={field} term={questions[field]}>
            {given[field]}
          </DescriptionList.Item>
        ))}
      </>
    </DescriptionList.Root>
  );
}

function SentNote({ form }: FormProps) {
  const email = useForm(form, ({ given }) => given.email);
  return <p>We send the decision to {email}.</p>;
}

function RequestForAgents() {
  const [form] = useState(createRequestForm);
  const current = useForm(form, (state) => state.current);
  const sent = useForm(form, (state) => state.sent);
  useEffect(() => form.connect(), [form]);

  return (
    <Page
      current={current}
      title={sent ? "Request sent" : ["Your details", "Dates", "Check your answers"][current]!}
      onSubmit={form.advance}
    >
      <Asked form={form} />
      <Changes form={form} />
      <Errors form={form} />
      {sent ? (
        <SentNote form={form} />
      ) : (
        <>
          {current === 0 && (
            <>
              <NameField form={form} />
              <EmailField form={form} />
              <TeamField form={form} />
            </>
          )}
          {current === 1 && (
            <>
              <LeaveDates form={form} />
              <CoverField form={form} />
            </>
          )}
          {current === 2 && <Review form={form} />}
          {actions(
            <>
              {current > 0 ? (
                <Button type="button" variant="outline" startIcon="arrow-left" onClick={form.back}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit">{current === 2 ? "Send request" : "Continue"}</Button>
            </>,
          )}
        </>
      )}
    </Page>
  );
}

export const FormForAgents: Story = {
  render: () => <RequestForAgents />,
};
