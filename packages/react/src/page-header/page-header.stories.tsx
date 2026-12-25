import "@culmen/css/badge.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/page-header.css";
import spec from "@culmen/core/specs/page-header";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/index.ts";
import { Breadcrumb } from "../breadcrumb/index.ts";
import { Button } from "../button/index.ts";
import { PageHeader } from "./index.ts";

const meta = {
  title: "Components/Layout/PageHeader",
  component: PageHeader,
  parameters: { spec },
  args: { title: "Invoices", description: "Every invoice sent this year.", focus: false },
  render: (args) => (
    <div style={{ inlineSize: "min(48rem, calc(100vw - 2rem))" }}>
      <PageHeader {...args} />
    </div>
  ),
} satisfies Meta<typeof PageHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryPart: Story = {
  parameters: { phoneHeight: 320 },
  render: (args) => (
    <div style={{ inlineSize: "min(48rem, calc(100vw - 2rem))" }}>
      <PageHeader
        {...args}
        title="Invoice 1042"
        description="Due on January 30."
        status={<Badge variant="warning">Draft</Badge>}
        breadcrumb={
          <Breadcrumb.Root>
            <Breadcrumb.Item href="#">Billing</Breadcrumb.Item>
            <Breadcrumb.Item current>Invoice 1042</Breadcrumb.Item>
          </Breadcrumb.Root>
        }
        actions={
          <>
            <Button variant="outline">Download</Button>
            <Button>Send</Button>
          </>
        }
      />
    </div>
  ),
};

export const LongTitle: Story = {
  args: {
    title: "Quarterly statement for the northern region including every subsidiary account",
  },
};
