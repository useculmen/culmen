import "@culmen/css/approval-request.css";
import "@culmen/css/change-review.css";
import "@culmen/css/date-range-picker.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/form.css";
import "@culmen/css/heading.css";
import { leaveFields, leaveStart, leaveSteps } from "@culmen/conformance/samples/app-form";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { Form, type FormProps } from "../form/form.tsx";
import { Heading } from "../heading/heading.tsx";

function Page(props: { children: JSX.Element }) {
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
      {props.children}
    </div>
  );
}

function Request(props: Partial<FormProps<typeof leaveFields>>) {
  const [sentTo, setSentTo] = createSignal<string>();
  return (
    <Show
      when={!sentTo()}
      fallback={
        <div>
          <Heading level={1} size="xl">
            Request sent
          </Heading>
          <p>We send the decision to {sentTo()}.</p>
        </div>
      }
    >
      <Form
        aria-label="Leave request"
        fields={leaveFields}
        steps={leaveSteps}
        headingLevel={1}
        submitLabel="Send request"
        controls={{
          leave: (control) => (
            <DateRangePicker
              {...control}
              locale="en-US"
              today="2026-10-09"
              defaultMonth="2026-10"
            />
          ),
          documents: (control) => <FileUpload {...control} accept={[".pdf", "image/*"]} multiple />,
        }}
        onSave={({ email }) => {
          setSentTo(email);
        }}
        {...props}
      />
    </Show>
  );
}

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
  render: () => (
    <Page>
      <Request />
    </Page>
  ),
};

export const FormStepWithErrors: Story = {
  render: () => (
    <Page>
      <Request
        defaultStep={1}
        errors={[
          { field: "leave", message: "Choose the first and last day of your leave" },
          { field: "cover", message: "Say who covers your work" },
        ]}
      />
    </Page>
  ),
};

export const FormReview: Story = {
  render: () => (
    <Page>
      <Request defaultStep={2} defaultValues={leaveStart} />
    </Page>
  ),
};

interface Asked {
  text: string;
  answer: (ok: boolean) => void;
}

function RequestForAgents() {
  const [asked, setAsked] = createSignal<readonly Asked[]>([]);
  const [operator, setOperator] = createSignal<Operator>();
  const ask = (text: string, signal: AbortSignal) => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    const request: Asked = {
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
  onSettled(() => {
    const made = createOperator({
      allow: ({ confirm }, { signal }) => confirm === undefined || ask(confirm, signal),
    });
    setOperator(() => made);
    connectWebMcp(made);
    return made.destroy;
  });
  return (
    <Page>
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
      <Show when={operator()}>{(made) => <ChangeReview staged={made().changes} />}</Show>
      <Request operator={operator()} actionNoun="Request" />
    </Page>
  );
}

export const FormForAgents: Story = {
  render: () => <RequestForAgents />,
};
