import "@culmen/css/action-group.css";
import "@culmen/css/badge.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/page-header.css";
import "@culmen/css/segmented-control.css";
import "@culmen/css/visually-hidden.css";
import spec from "@culmen/core/specs/page-header";
import {
  addIcon,
  arrowLeftIcon,
  copyIcon,
  deleteIcon,
  downloadIcon,
  searchIcon,
  uploadIcon,
} from "@culmen/icons";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActionGroup } from "../action-group/action-group.tsx";
import { Badge } from "../badge/badge.tsx";
import { Breadcrumb } from "../breadcrumb/breadcrumb.tsx";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { PageHeader } from "./page-header.tsx";

const meta = {
  title: "Components/Layout/PageHeader",
  component: PageHeader,
  parameters: { spec },
  args: { title: "Invoices", description: "Every invoice sent this year.", focus: false },
  render: (args) => (
    <div style={{ "inline-size": "min(48rem, calc(100vw - 2rem))" }}>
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
    <div style={{ "inline-size": "min(48rem, calc(100vw - 2rem))" }}>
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

export const SearchAndViews: Story = {
  parameters: { phoneHeight: 200 },
  render: (args) => (
    <div style={{ "inline-size": "min(64rem, calc(100vw - 2rem))" }}>
      <PageHeader
        {...args}
        title="Orders"
        description="Twelve wait for a label."
        actions={
          <ActionGroup
            actions={[
              { value: "import", label: "Import", icon: uploadIcon },
              { value: "export", label: "Export", icon: downloadIcon },
              { value: "new", label: "New order", icon: addIcon, primary: true },
            ]}
          />
        }
      >
        <div style={{ flex: "1", "inline-size": "14rem", "min-inline-size": 0 }}>
          <InputGroup
            label={<VisuallyHidden>Find an order</VisuallyHidden>}
            start={<Icon icon={searchIcon} decorative />}
            type="search"
            placeholder="Find an order"
          />
        </div>
        <SegmentedControl label="View" labelHidden items={["List", "Board"]} defaultValue="List" />
      </PageHeader>
    </div>
  ),
};

export const BackToTheList: Story = {
  parameters: { phoneHeight: 200 },
  render: (args) => (
    <div style={{ "inline-size": "min(48rem, calc(100vw - 2rem))" }}>
      <PageHeader
        {...args}
        title="Order SO-6120"
        description="Mona Castillo ordered one item on March 12. It is packed and waits for a label."
        start={<IconButton icon={arrowLeftIcon} aria-label="Back to the orders" />}
        actions={
          <ActionGroup
            actions={[
              { value: "copy", label: "Copy the link", icon: copyIcon },
              { value: "delete", label: "Delete", icon: deleteIcon },
              { value: "ship", label: "Ship", primary: true },
            ]}
          />
        }
      />
    </div>
  ),
};
