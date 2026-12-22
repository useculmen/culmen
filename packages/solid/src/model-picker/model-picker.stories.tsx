import "@culmen/css/model-picker.css";
import "@culmen/css/prompt-editor.css";
import type { Model } from "@culmen/core";
import spec from "@culmen/core/specs/model-picker";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { ModelPicker } from "./model-picker.tsx";

const models: readonly Model[] = [
  {
    value: "swift",
    label: "Swift 2",
    provider: "North",
    description: "Quick responses to everyday questions",
    abilities: ["Images"],
  },
  {
    value: "deep",
    label: "Deep 2",
    provider: "North",
    description: "Hard problems that take longer",
    abilities: ["Images", "Web search", "Code"],
  },
  {
    value: "draft",
    label: "Draft",
    provider: "Harbor",
    description: "Writing and editing",
    abilities: ["Web search"],
  },
  { value: "sums", label: "Sums", provider: "Harbor", description: "Tables and calculations" },
  { value: "sketch", label: "Sketch", provider: "Harbor", abilities: ["Makes images"] },
  {
    value: "small",
    label: "Small",
    provider: "This device",
    description: "Private and works offline",
  },
  { value: "medium", label: "Medium", provider: "This device", description: "Needs 16 GB memory" },
  {
    value: "large",
    label: "Large",
    provider: "This device",
    description: "Needs 64 GB memory",
    disabled: true,
  },
];

const meta = {
  title: "Components/Conversation/ModelPicker",
  component: ModelPicker,
  parameters: { spec, docs: { story: { height: "28rem" } } },
  args: { models, defaultValue: "swift" },
} satisfies Meta<typeof ModelPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SeveralModels: Story = {
  render: () => <ModelPicker multiple models={models} defaultValue={["swift", "deep", "draft"]} />,
};

export const InThePrompt: Story = {
  render: () => (
    <PromptEditor
      aria-label="Message"
      placeholder="Ask anything"
      onAttach={() => {}}
      end={<ModelPicker models={models} defaultValue="deep" />}
    />
  ),
};
