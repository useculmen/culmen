import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/timeline.css";
import spec from "@culmen/core/specs/timeline";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Link } from "../link/link.tsx";
import { Stack } from "../stack/stack.tsx";
import { Timeline } from "./timeline.tsx";

const meta = {
  title: "Components/Data display/Timeline",
  component: Timeline,
  parameters: { spec },
  args: {
    "aria-label": "Order history",
    events: [
      {
        id: "delivered",
        time: "2026-08-20T14:05Z",
        title: "Delivered",
        description: "Signed for at the front desk",
        tone: "success",
      },
      {
        id: "failed",
        time: "2026-08-20T09:40Z",
        title: "Delivery failed",
        description: "Nobody was at the address",
        tone: "danger",
      },
      { id: "shipped", time: "2026-08-19T18:10Z", title: "Shipped from Rotterdam" },
      { id: "placed", time: "2026-08-19T16:30Z", title: "Order placed", description: "3 items" },
    ],
  },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <Timeline {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Timeline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ByMonth: Story = {
  args: {
    "aria-label": "Contract history",
    groupBy: "month",
    events: [
      { id: "draft", time: "2026-06-03", title: "Draft sent" },
      {
        id: "comments",
        time: "2026-06-18",
        title: "Comments received",
        description: "Two changes to the payment terms",
      },
      { id: "signed", time: "2026-07-01", title: "Signed by both sides", tone: "success" },
      { id: "renewal", time: "2027-07-01", title: "Renewal due" },
    ],
  },
};

export const LongText: Story = {
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <Timeline
        {...args}
        groupBy="none"
        events={[
          {
            id: "note",
            time: "2026-08-20T14:05Z",
            title: "The delivery address was changed to the warehouse behind the main building",
            description: (
              <>
                See <Link href="#order">order-2026-08-20-rotterdam-warehouse-delivery-0001</Link>
              </>
            ),
          },
          { id: "placed", time: "2026-08-19T16:30Z", title: "Order placed" },
        ]}
      />
    </Stack>
  ),
};
