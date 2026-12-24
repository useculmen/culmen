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
import { blocks } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { isWaiting, type StagedChange } from "@culmen/core/engines/operate";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { DescriptionList } from "../description-list/description-list.tsx";
import { ErrorSummary } from "../error-summary/error-summary.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stepper } from "../stepper/stepper.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";

const steps = [{ label: "Your details" }, { label: "Dates" }, { label: "Review" }];

const stack = { display: "grid", gap: "1.25rem" };

const actions = (children: JSX.Element) => (
  <div style={{ display: "flex", "justify-content": "space-between", gap: "0.75rem" }}>
    {children}
  </div>
);

function Page(props: {
  current: number;
  title: string;
  onSubmit?: () => void;
  children: JSX.Element;
}) {
  return (
    <div
      style={{
        display: "grid",
        "grid-template-columns": "minmax(0, 32rem)",
        "justify-content": "center",
        "align-content": "start",
        "min-block-size": "100dvh",
        padding: "clamp(1rem, 4vw, 2rem)",
        "box-sizing": "border-box",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <form
        novalidate
        style={stack}
        onSubmit={(event) => {
          event.preventDefault();
          props.onSubmit?.();
        }}
      >
        <Stepper steps={steps} current={props.current} aria-label="Leave request" />
        <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>{props.title}</h1>
        {props.children}
      </form>
    </div>
  );
}

const page = (current: number, title: string, children: JSX.Element) => (
  <Page current={current} title={title}>
    {children}
  </Page>
);

const answers = [
  ["Name", "Ada Okafor"],
  ["Team", "Platform"],
  ["Dates", "October 14 to October 22, 2026"],
  ["Cover", "Grace will cover the on-call rota."],
  ["Documents", "travel-booking.pdf"],
];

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
        <TextField label="Full name" name="name" autocomplete="name" required />
        <TextField
          label="Work email"
          type="email"
          name="email"
          autocomplete="email"
          description="We send the decision here."
          required
        />
        <NativeSelect
          label="Team"
          name="team"
          placeholder="Choose a team"
          items={["Design", "Platform", "Support"]}
          required
        />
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
              <For each={answers}>
                {([term, answer]) => (
                  <DescriptionList.Item term={term}>{answer}</DescriptionList.Item>
                )}
              </For>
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

const teams = ["Design", "Platform", "Support"] as const;

const questions = {
  name: "Full name",
  email: "Work email",
  team: "Team",
  firstDay: "First day",
  lastDay: "Last day",
  cover: "Cover",
} as const;

type Answer = keyof typeof questions;

const fields = Object.keys(questions) as Answer[];

const questionsOf: readonly (readonly Answer[])[] = [
  ["name", "email", "team"],
  ["firstDay", "lastDay", "cover"],
  [],
];

const problemWith = (given: Record<Answer, string>, field: Answer) => {
  const value = given[field].trim();
  if (value === "") return `${questions[field]} is missing`;
  if (field === "email" && !/^\S+@\S+$/.test(value)) return "Work email needs an @";
  if (field === "lastDay" && value < given.firstDay) return "Last day is before the first day";
  return undefined;
};

interface Request {
  text: string;
  answer: (ok: boolean) => void;
}

function RequestForAgents() {
  const [given, setGiven] = createSignal<Record<Answer, string>>({
    name: "",
    email: "",
    team: "",
    firstDay: "",
    lastDay: "",
    cover: "",
  });
  const [current, setCurrent] = createSignal(0);
  const [errors, setErrors] = createSignal<{ field: string; message: string }[]>([]);
  const [sent, setSent] = createSignal(false);
  const [asked, setAsked] = createSignal<readonly Request[]>([]);
  const [open, setOpen] = createSignal<readonly StagedChange[]>([]);

  const answer = (field: Answer, value: string) => setGiven((all) => ({ ...all, [field]: value }));
  const problems = (among: readonly Answer[]) =>
    among.flatMap((field) => {
      const message = problemWith(given(), field);
      return message ? [{ field, message }] : [];
    });
  const advance = () => {
    const found = problems(current() === 2 ? fields : questionsOf[current()]!);
    setErrors(found);
    if (found.length > 0) return;
    if (current() === 2) setSent(true);
    else setCurrent(current() + 1);
  };
  const back = () => {
    setErrors([]);
    setCurrent(current() - 1);
  };

  const ask = (text: string, signal: AbortSignal) => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    const request: Request = {
      text,
      answer: (ok) => {
        setAsked((all) => all.filter((entry) => entry !== request));
        resolve(ok);
      },
    };
    setAsked((all) => [...all, request]);
    signal.addEventListener("abort", () => queueMicrotask(() => request.answer(false)), {
      once: true,
    });
    return promise;
  };
  const [operator, setOperator] = createSignal<Operator>();
  const { readRequest, fillRequest, sendRequest } = blocks.form.actions;
  const stateOf = (field: Answer): AppState<string> => ({
    key: field,
    label: questions[field],
    read: () => given()[field],
    write: (value) => answer(field, value),
  });
  onSettled(() => {
    const made = createOperator({
      allow: ({ confirm }, { signal }) => confirm === undefined || ask(confirm, signal),
    });
    const { changes, offer, destroy } = made;
    setOperator(() => made);
    changes.subscribe(() => setOpen(changes.changes().filter(isWaiting)));
    offer({
      readRequest: defineAction(readRequest, () => ({
        answers: given(),
        step: steps[current()]!.label,
        missing: problems(fields).map(({ message }) => message),
        sent: sent(),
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
        setSent(true);
      }),
    });
    connectWebMcp(made);
    return destroy;
  });

  const range = () => {
    const { firstDay: start, lastDay: end } = given();
    return start && end ? ([start, end] as const) : null;
  };

  return (
    <Page
      current={current()}
      title={sent() ? "Request sent" : ["Your details", "Dates", "Check your answers"][current()]!}
      onSubmit={advance}
    >
      <Show when={asked()[0]}>
        {(request) => (
          <ApprovalRequest
            title={request().text}
            onApprove={() => request().answer(true)}
            onDeny={() => request().answer(false)}
          >
            An agent asks for this. Check the answers first.
          </ApprovalRequest>
        )}
      </Show>
      <Show when={open().length > 0}>
        <ChangeReview
          changes={open()}
          onKeep={(ids) => void operator()!.changes.keep(ids)}
          onUndo={(ids) => void operator()!.changes.undo(ids)}
        />
      </Show>
      <Show when={errors().length > 0}>
        <ErrorSummary errors={errors()} />
      </Show>
      <Show when={!sent()} fallback={<p>We send the decision to {given().email}.</p>}>
        <Switch>
          <Match when={current() === 0}>
            <TextField
              label={questions.name}
              name="name"
              autocomplete="name"
              value={given().name}
              onValueChange={(value) => answer("name", value)}
              required
            />
            <TextField
              label={questions.email}
              type="email"
              name="email"
              autocomplete="email"
              description="We send the decision here."
              value={given().email}
              onValueChange={(value) => answer("email", value)}
              required
            />
            <NativeSelect
              label={questions.team}
              name="team"
              placeholder="Choose a team"
              items={teams}
              value={given().team}
              onValueChange={(value) => answer("team", value)}
              required
            />
          </Match>
          <Match when={current() === 1}>
            <DateRangePicker
              label="Leave dates"
              startName="firstDay"
              endName="lastDay"
              locale="en-US"
              today="2026-10-09"
              defaultMonth="2026-10"
              value={range()}
              onValueChange={(value) => {
                answer("firstDay", value?.[0] ?? "");
                answer("lastDay", value?.[1] ?? "");
              }}
              required
            />
            <TextArea
              label={questions.cover}
              name="cover"
              description="Who picks up your work while you are away?"
              value={given().cover}
              onValueChange={(value) => answer("cover", value)}
              required
            />
          </Match>
          <Match when={current() === 2}>
            <DescriptionList.Root>
              <For each={fields}>
                {(field) => (
                  <DescriptionList.Item term={questions[field]}>
                    {given()[field]}
                  </DescriptionList.Item>
                )}
              </For>
            </DescriptionList.Root>
          </Match>
        </Switch>
        {actions(
          <>
            <Show when={current() > 0} fallback={<span />}>
              <Button type="button" variant="outline" startIcon="arrow-left" onClick={back}>
                Back
              </Button>
            </Show>
            <Button type="submit">{current() === 2 ? "Send request" : "Continue"}</Button>
          </>,
        )}
      </Show>
    </Page>
  );
}

export const FormForAgents: Story = {
  render: () => <RequestForAgents />,
};
