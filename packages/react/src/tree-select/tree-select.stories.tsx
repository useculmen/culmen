import "@culmen/css/tree-select.css";
import spec from "@culmen/core/specs/tree-select";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TreeSelect } from "./tree-select.tsx";
import type { TreeSelectItemData } from "./types.ts";

const teams: TreeSelectItemData[] = [
  {
    value: "engineering",
    label: "Engineering",
    children: [
      {
        value: "platform",
        label: "Platform",
        children: [
          { value: "build", label: "Build and release" },
          { value: "cloud", label: "Cloud infrastructure" },
        ],
      },
      { value: "mobile", label: "Mobile" },
      { value: "web", label: "Web" },
    ],
  },
  {
    value: "design",
    label: "Design",
    children: [
      { value: "brand", label: "Brand" },
      {
        value: "research",
        label: "Research and accessibility for every product in every region",
      },
    ],
  },
  { value: "legal", label: "Legal", disabled: true },
  { value: "support", label: "Support" },
];

const meta = {
  title: "Components/Forms/TreeSelect",
  component: TreeSelect<boolean>,
  parameters: { spec },
  args: {
    label: "Team",
    description: "Who works on this.",
    placeholder: "Choose a team",
    items: teams,
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem", maxInlineSize: "100%" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TreeSelect<boolean>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  parameters: { screenshot: { width: 416, height: 520 } },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "21rem" }}>
        <Story />
      </div>
    ),
  ],
  args: { defaultOpen: true, defaultValue: "cloud", clearable: true },
};

export const Multiple: Story = {
  parameters: { screenshot: { width: 416, height: 520 } },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "21rem" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    label: "Teams",
    placeholder: "Choose teams",
    multiple: true,
    clearable: true,
    defaultOpen: true,
    defaultValue: ["build", "cloud", "mobile", "brand"],
    defaultExpanded: ["design"],
  },
};

export const LongName: Story = { args: { defaultValue: "research", clearable: true } };

export const ReadOnly: Story = {
  args: {
    label: "Teams",
    multiple: true,
    readOnly: true,
    defaultValue: ["build", "cloud", "mobile", "research", "support"],
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <TreeSelect {...args} key={size} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose a team." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "mobile" } };
