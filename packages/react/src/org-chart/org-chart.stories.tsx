import "@culmen/css/org-chart.css";
import "@culmen/css/badge.css";
import { manyPeople, orgPeople } from "@culmen/conformance/samples/org-chart";
import spec from "@culmen/core/specs/org-chart";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { OrgChart } from "./org-chart.tsx";

const meta = {
  title: "Components/Data display/OrgChart",
  component: OrgChart,
  parameters: {
    spec,
    layout: "padded",
    screenshot: { width: 1100, height: 640 },
    phoneHeight: 760,
  },
  args: { people: orgPeople, defaultValue: "ben" },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "calc(100vw - 2rem)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OrgChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryoneOpen: Story = {
  parameters: { phoneHeight: 1110 },
  args: { defaultExpanded: ["ada", "ben", "cal", "dia", "eli", "fay"], defaultValue: "hana" },
};

export const SeveralAtTheTop: Story = {
  args: {
    searchable: false,
    defaultValue: null,
    people: orgPeople.filter(({ id }) => id !== "ada"),
  },
};

export const OwnCards: Story = {
  args: {
    searchable: false,
    renderPerson: (person) => (
      <span style={{ display: "grid", gap: "0.25rem", justifyItems: "start" }}>
        <strong>{person.name}</strong>
        <Badge>{person.title ?? "Open role"}</Badge>
      </span>
    ),
  },
};

export const LargeCompany: Story = {
  parameters: { screenshot: { width: 1100, height: 830 }, phoneHeight: 1380 },
  args: { people: manyPeople(400), defaultValue: "100" },
};
