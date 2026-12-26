import "@culmen/css/approval-request.css";
import "@culmen/css/change-review.css";
import "@culmen/css/date-range-picker.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/form.css";
import "@culmen/css/heading.css";
import { leaveFields, leaveStart, leaveSteps } from "@culmen/conformance/samples/app-form";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState, type ReactNode } from "react";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { Form, type FormControls, type FormProps } from "../form/index.ts";
import { Heading } from "../heading/heading.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

function Page({ children }: { children: ReactNode }) {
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
      {children}
    </div>
  );
}

const controls: FormControls<typeof leaveFields> = {
  leave: (control) => (
    <DateRangePicker {...control} locale="en-US" today="2026-10-09" defaultMonth="2026-10" />
  ),
  documents: (control) => <FileUpload {...control} accept={[".pdf", "image/*"]} multiple />,
};

function Request(props: Partial<FormProps<typeof leaveFields>>) {
  const [sentTo, setSentTo] = useState<string>();
  if (sentTo)
    return (
      <div>
        <Heading level={1} size="xl">
          Request sent
        </Heading>
        <p>We send the decision to {sentTo}.</p>
      </div>
    );
  return (
    <Form
      aria-label="Leave request"
      fields={leaveFields}
      steps={leaveSteps}
      headingLevel={1}
      submitLabel="Send request"
      controls={controls}
      onSave={({ email }) => {
        setSentTo(email);
      }}
      {...props}
    />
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

interface Agents {
  asked: readonly Asked[];
  operator?: Operator;
}

const createAgents = () => {
  const { get, set, subscribe } = createScreenStore<Agents>({ asked: [] });
  const ask = (text: string, signal: AbortSignal) => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    const request: Asked = {
      text,
      answer: (ok) => {
        set({ asked: get().asked.filter((entry) => entry !== request) });
        resolve(ok);
      },
    };
    set({ asked: [...get().asked, request] });
    signal.addEventListener("abort", () => queueMicrotask(() => request.answer(false)), {
      once: true,
    });
    return promise;
  };
  return {
    get,
    subscribe,
    connect: () => {
      const operator = createOperator({
        allow: ({ confirm }, { signal }) => confirm === undefined || ask(confirm, signal),
      });
      set({ operator });
      connectWebMcp(operator);
      return operator.destroy;
    },
  };
};

function RequestForAgents() {
  const [agents] = useState(createAgents);
  const request = useScreen(agents, () => agents.get().asked[0]);
  const operator = useScreen(agents, () => agents.get().operator);
  useEffect(() => agents.connect(), [agents]);
  return (
    <Page>
      {request && (
        <ApprovalRequest
          title={request.text}
          onApprove={() => request.answer(true)}
          onDeny={() => request.answer(false)}
        >
          An agent asks for this. Check the answers first.
        </ApprovalRequest>
      )}
      {operator && <ChangeReview staged={operator.changes} />}
      <Request operator={operator} actionNoun="Request" />
    </Page>
  );
}

export const FormForAgents: Story = {
  render: () => <RequestForAgents />,
};
