import "@culmen/css/badge.css";
import "@culmen/css/link-list.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/link-list";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { Text } from "../text/text.tsx";
import { LinkList } from "./index.ts";

const issues = [
  { id: "CUL-142", title: "Sort order is lost on reload", state: "In progress" },
  { id: "CUL-143", title: "Add a phone layout", state: "Todo" },
  { id: "CUL-144", title: "Export the table as a file", state: "Todo" },
];

const meta = {
  title: "Components/Navigation/LinkList",
  component: LinkList.Root,
  parameters: { spec },
  render: () => (
    <LinkList.Root aria-label="Issues" style={{ inlineSize: "22rem" }}>
      {issues.map((issue, index) => (
        <LinkList.Item key={issue.id} href={`#issue=${issue.id}`} current={index === 0}>
          {issue.title}
        </LinkList.Item>
      ))}
    </LinkList.Root>
  ),
} satisfies Meta<typeof LinkList.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneOpen: Story = {};

function Issues() {
  const [open, setOpen] = useState("CUL-143");
  return (
    <LinkList.Root aria-label="Issues" style={{ inlineSize: "22rem" }}>
      {issues.map((issue) => (
        <LinkList.Item
          key={issue.id}
          href={`#issue=${issue.id}`}
          current={open === issue.id}
          onClick={() => setOpen(issue.id)}
        >
          <Text size="sm" tone="muted">
            {issue.id}
          </Text>
          <Text truncate style={{ flex: 1 }}>
            {issue.title}
          </Text>
          <Badge variant="neutral">{issue.state}</Badge>
        </LinkList.Item>
      ))}
    </LinkList.Root>
  );
}

export const RowsWithDetails: Story = { render: () => <Issues /> };

const manyIssues = Array.from({ length: 500 }, (_, index) => ({
  id: `CUL-${900 - index}`,
  title: issues[index % issues.length]!.title,
}));

export const VirtualLongList: Story = {
  render: () => (
    <div style={{ inlineSize: "22rem", blockSize: "14rem", overflowY: "auto" }}>
      <LinkList.Root virtual aria-label="Issues">
        {manyIssues.map((issue, index) => (
          <LinkList.Item key={issue.id} href={`#issue=${issue.id}`} current={index === 0}>
            <Text size="sm" tone="muted">
              {issue.id}
            </Text>
            <Text truncate style={{ flex: 1 }}>
              {issue.title}
            </Text>
          </LinkList.Item>
        ))}
      </LinkList.Root>
    </div>
  ),
};
