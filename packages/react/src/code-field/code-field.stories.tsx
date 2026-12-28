import "@culmen/css/code-field.css";
import {
  columns,
  formula,
  formulaFunctions,
  query,
  queryProblems,
  settings,
  wrongQuery,
} from "@culmen/conformance/samples/code-field";
import spec from "@culmen/core/specs/code-field";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { CodeField } from "./code-field.tsx";

const meta = {
  title: "Components/Forms/CodeField",
  component: CodeField,
  parameters: { spec },
  args: { label: "Query", language: "sql", completions: columns },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "min(36rem, 100%)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CodeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    description: "Runs against a copy of your data.",
    lineNumbers: true,
    defaultValue: query,
  },
};

export const Suggestions: Story = {
  args: { defaultValue: "select " },
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole("textbox");
    await userEvent.type(field, "co");
    await within(canvasElement).findByRole("listbox");
  },
};

export const Problems: Story = {
  args: {
    lineNumbers: true,
    defaultValue: wrongQuery,
    problems: queryProblems,
    invalid: true,
  },
};

export const Formula: Story = {
  args: {
    label: "Discount",
    description: "Works out a new value for each row.",
    language: "formula",
    singleLine: true,
    completions: formulaFunctions,
    defaultValue: formula,
  },
};

export const Settings: Story = {
  args: {
    label: "Settings",
    language: "json",
    lineNumbers: true,
    tabIndents: true,
    completions: [],
    defaultValue: settings,
  },
};

export const Wrapped: Story = {
  args: { wrap: true, lineNumbers: true, defaultValue: query.replaceAll("\nfrom", " from") },
};

export const Empty: Story = { args: { placeholder: "select * from orders" } };

export const Disabled: Story = { args: { disabled: true, defaultValue: "select 1" } };

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <CodeField key={size} {...args} size={size} label={size} defaultValue="select 1" />
      ))}
    </div>
  ),
};
