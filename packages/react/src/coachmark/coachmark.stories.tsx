import "@culmen/css/button.css";
import "@culmen/css/coachmark.css";
import spec from "@culmen/core/specs/coachmark";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Coachmark } from "./coachmark.tsx";
import type { CoachmarkProps } from "./types.ts";

const Screen = (props: CoachmarkProps) => (
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      alignContent: "start",
      justifyContent: "center",
      gap: "1rem",
      inlineSize: "min(28rem, 90vi)",
      minBlockSize: props.defaultOpen ? "14rem" : undefined,
    }}
  >
    <Button variant="outline">Print</Button>
    <Coachmark {...props}>
      <Button variant="outline">{props.children}</Button>
    </Coachmark>
    <Button variant="outline">Share</Button>
  </div>
);

const meta = {
  title: "Components/Overlays/Coachmark",
  component: Coachmark,
  parameters: { spec, screenshot: { width: 520, height: 288 } },
  args: {
    children: "Export",
    title: "Export to a file",
    description: "Send a report to people outside the app, as a PDF or a spreadsheet.",
  },
  render: (args: CoachmarkProps) => <Screen {...args} />,
} satisfies Meta<typeof Coachmark>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const WithAction: Story = {
  args: { defaultOpen: true },
  render: (args) => <Screen {...args} actions={<Button size="sm">Show me</Button>} />,
};
