import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checklist.css";
import "@culmen/css/coachmark.css";
import "@culmen/css/tour.css";
import spec from "@culmen/core/specs/checklist";
import type { ChecklistStatus } from "@culmen/core";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { Coachmark } from "../coachmark/index.ts";
import { Tour } from "../tour/index.ts";
import { Checklist } from "./checklist.tsx";
import type { ChecklistProps, ChecklistTask } from "./types.ts";

const Setup = (props: ChecklistProps) => {
  const [finished, setFinished] = useState<readonly string[]>([]);
  const isFinished = (id: string) => finished.includes(id);
  const tasks = props.tasks.map((task) =>
    isFinished(task.id) ? { ...task, status: "done" as const } : task,
  );
  const toggle = (id: string) =>
    setFinished((ids) => (ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id]));
  return (
    <Card style={{ inlineSize: "min(30rem, 90vi)" }}>
      <Checklist {...props} tasks={tasks}>
        {({ id, status, disabled }) =>
          !disabled &&
          (status === "pending" || isFinished(id)) && (
            <Button size="sm" variant="outline" onClick={() => toggle(id)}>
              {isFinished(id) ? "Undo" : "Start"}
            </Button>
          )
        }
      </Checklist>
    </Card>
  );
};

const tasks: readonly ChecklistTask[] = [
  { id: "project", label: "Create a project", status: "done" },
  {
    id: "invite",
    label: "Invite your team",
    description: "Work on issues together and mention each other.",
    status: "pending",
  },
  { id: "import", label: "Import your issues", status: "pending" },
  {
    id: "billing",
    label: "Add a payment method",
    description: "Only the owner of the workspace can do this.",
    status: "pending",
    disabled: true,
  },
  { id: "theme", label: "Pick a theme", status: "pending", optional: true },
];

const withStatus = (status: ChecklistStatus) =>
  tasks.map((task) => ({ ...task, status, disabled: false }));

const meta = {
  title: "Components/Feedback/Checklist",
  component: Checklist,
  parameters: { spec },
  args: {
    title: "Get started",
    description: "Set up your workspace in a few minutes.",
    tasks,
    onClose: () => {},
  },
  render: (args: ChecklistProps) => <Setup {...args} />,
} satisfies Meta<typeof Checklist>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Workspace = () => {
  const [isTouring, setIsTouring] = useState(false);
  const [hasToured, setHasToured] = useState(false);
  const [hasSeenExport, setHasSeenExport] = useState(false);
  return (
    <div style={{ display: "grid", gap: "1.5rem", inlineSize: "min(30rem, 90vi)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <Button id="workspace-create">New issue</Button>
        <Button id="workspace-search" variant="outline">
          Search
        </Button>
        <Coachmark
          title="Export to a file"
          description="Send your issues to people outside the app."
          seen={hasSeenExport || isTouring}
          onSeenChange={setHasSeenExport}
        >
          <Button variant="outline">Export</Button>
        </Coachmark>
      </div>
      <Card>
        <Checklist
          title="Get started"
          tasks={[
            { id: "project", label: "Create a project", status: "done" },
            {
              id: "tour",
              label: "Look around",
              description: "Two stops, less than a minute.",
              status: hasToured ? "done" : "pending",
            },
          ]}
        >
          {({ id }) =>
            id === "tour" && (
              <Button size="sm" variant="outline" onClick={() => setIsTouring(true)}>
                Take the tour
              </Button>
            )
          }
        </Checklist>
      </Card>
      <Tour
        open={isTouring}
        onOpenChange={(open, { reason }) => {
          setIsTouring(open);
          if (reason === "done-press") setHasToured(true);
        }}
        steps={[
          {
            target: "#workspace-create",
            title: "Report a problem",
            description: "Write down what went wrong.",
          },
          {
            target: "#workspace-search",
            title: "Find any issue",
            description: "Search by title or number.",
          },
        ]}
      />
    </div>
  );
};

export const WithTour: Story = { render: () => <Workspace /> };

export const Complete: Story = {
  args: { tasks: withStatus("done") },
};
