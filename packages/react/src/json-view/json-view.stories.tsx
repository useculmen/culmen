import "@culmen/css/json-view.css";
import {
  jsonPerson,
  jsonResponse,
  jsonWidth,
  longJson,
  oddJson,
} from "@culmen/conformance/samples/json";
import spec from "@culmen/core/specs/json-view";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { JsonView } from "./json-view.tsx";

const meta = {
  title: "Components/Data display/JsonView",
  component: JsonView,
  parameters: { spec },
  args: { "aria-label": "Invoice", value: jsonResponse, style: { inlineSize: jsonWidth } },
} satisfies Meta<typeof JsonView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Small: Story = {
  args: { "aria-label": "Person", value: jsonPerson, defaultExpanded: ["/tags"] },
};

export const Opened: Story = { args: { defaultExpanded: ["/customer", "/lines", "/lines/0"] } };

export const OddValues: Story = { args: { "aria-label": "Odd values", value: oddJson } };

export const LongList: Story = {
  args: {
    "aria-label": "Rows",
    value: longJson,
    defaultExpanded: ["/0"],
    style: { inlineSize: jsonWidth, blockSize: "20rem", overflowY: "auto" },
  },
};
