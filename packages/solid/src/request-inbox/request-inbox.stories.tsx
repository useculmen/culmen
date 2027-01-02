import "@culmen/css/approval-request.css";
import "@culmen/css/request-inbox.css";
import "@culmen/css/question.css";
import spec from "@culmen/core/specs/request-inbox";
import type { RequestRow } from "@culmen/core";
import { createSignal, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Question } from "../question/question.tsx";
import { RequestInbox } from "./request-inbox.tsx";

const requests: RequestRow[] = [
  {
    id: "migration",
    title: "Run the database migration",
    kind: "approval",
    agent: "Release agent",
    description: "Adds a column to 2 million rows",
    note: "Expires in 4 min",
    blocks: 2,
  },
  {
    id: "region",
    title: "Which region should the load test use?",
    kind: "question",
    agent: "Test agent",
    blocks: 1,
  },
  {
    id: "notes",
    title: "Publish the release notes",
    kind: "approval",
    agent: "Docs agent",
    description: "docs/releases/2-4.md",
  },
];

const meta = {
  title: "Components/Agents/RequestInbox",
  component: RequestInbox,
  parameters: { spec },
  args: { items: requests, defaultValue: "migration" },
  render: (args) => (
    <div style={{ "max-inline-size": "22rem" }}>
      <RequestInbox {...args} />
    </div>
  ),
} satisfies Meta<typeof RequestInbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Requests: Story = {};

export const NothingOpen: Story = { args: { defaultValue: null } };

export const Empty: Story = { args: { items: [], defaultValue: null } };

export const OwnEmptyText: Story = {
  args: { items: [], defaultValue: null, empty: "Every agent has what it needs." },
};

export const LongText: Story = {
  args: {
    items: [
      {
        id: "long",
        title:
          "Replace the retry loop in packages/upload/src/resumable-multipart-upload-controller.ts and delete the old one",
        kind: "approval",
        agent: "Refactoring agent for the upload service",
        description:
          "Touches 14 files in 3 packages. The old loop stays available behind a flag until the next release, so a rollback needs no deploy.",
        note: "Expires tomorrow at 09:00",
        blocks: 12,
      },
      ...requests.slice(1),
    ],
    defaultValue: "long",
  },
};

export const AnswerInTurn: Story = {
  render: () => {
    const [items, setItems] = createSignal(requests);
    const [open, setOpen] = createSignal<string | null>("migration");
    const request = () => items().find(({ id }) => id === open());
    const answer = () => setItems((all) => all.filter(({ id }) => id !== open()));
    return (
      <div
        style={{
          display: "grid",
          gap: "1.5rem",
          "grid-template-columns": "repeat(auto-fit, minmax(min(18rem, 100%), 1fr))",
          "max-inline-size": "48rem",
        }}
      >
        <RequestInbox items={items()} value={open()} onValueChange={setOpen} />
        <Show when={request()} keyed>
          {(item) => (
            <Show
              when={item.kind === "approval"}
              fallback={
                <Question
                  question={item.title}
                  options={[
                    { value: "eu", label: "Europe" },
                    { value: "us", label: "United States" },
                  ]}
                  onAnswer={answer}
                />
              }
            >
              <ApprovalRequest title={item.title} onApprove={answer} onDeny={answer} />
            </Show>
          )}
        </Show>
      </div>
    );
  },
};

export const LostConnection: Story = { args: { connection: "offline" } };
