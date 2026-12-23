import "@culmen/css/query-builder.css";
import spec from "@culmen/core/specs/query-builder";
import type { FilterField } from "@culmen/core/filter";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { QueryBuilder } from "./query-builder.tsx";

const fields: FilterField[] = [
  { key: "status", label: "Status", options: ["Draft", "Sent", "Paid", "Late"] },
  { key: "customer", label: "Customer" },
  { key: "total", label: "Total", type: "number" },
  { key: "due", label: "Due", type: "date" },
];

const meta = {
  title: "Components/Data display/QueryBuilder",
  component: QueryBuilder,
  parameters: { spec, screenshot: { width: 800, height: 420 } },
  args: {
    fields,
    onValueChange: fn(),
    defaultValue: {
      match: "all",
      rules: [
        { key: "status", operator: "is", values: ["Sent", "Late"] },
        {
          match: "any",
          rules: [
            { key: "total", operator: "between", values: ["500", "2000"] },
            { key: "customer", operator: "contains", values: ["north"] },
          ],
        },
      ],
    },
  },
  render: (args) => (
    <div style={{ "inline-size": "min(46rem, calc(100vw - 2rem))" }}>
      <QueryBuilder {...args} />
    </div>
  ),
} satisfies Meta<typeof QueryBuilder>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { parameters: { phoneHeight: 520 } };

export const WithoutConditions: Story = { args: { defaultValue: { match: "all", rules: [] } } };
