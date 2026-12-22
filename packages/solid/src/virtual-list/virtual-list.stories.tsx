import "@culmen/css/virtual-list.css";
import "@culmen/css/item.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/virtual-list";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal, type Accessor } from "solid-js";
import { Item } from "../item/item.tsx";
import { Stack } from "../stack/stack.tsx";
import { VirtualList } from "./virtual-list.tsx";

interface Delivery {
  id: string;
  title: string;
  note: string;
}

const notes = [
  "Left the warehouse",
  "Waiting for a signature. The driver tries again tomorrow between 9 and 12, and leaves a card at the door if nobody is in",
  "Delivered",
  "Held at the border until the invoice arrives",
];

const deliveries = (from: number, count: number): Delivery[] =>
  Array.from({ length: count }, (_, at) => ({
    id: String(from + at),
    title: `Delivery ${from + at}`,
    note: notes[Math.abs(from + at) % notes.length]!,
  }));

const Row = (props: { delivery: Delivery }) => (
  <Item.Root>
    <Item.Content>
      <Item.Title>{props.delivery.title}</Item.Title>
      <Item.Description>{props.delivery.note}</Item.Description>
    </Item.Content>
  </Item.Root>
);

const meta = {
  title: "Components/Data display/VirtualList",
  component: VirtualList,
  parameters: { spec },
  args: {
    "aria-label": "Deliveries",
    items: deliveries(1, 10_000),
    itemKey: (delivery: Delivery) => delivery.id,
    children: (delivery: Accessor<Delivery>) => <Row delivery={delivery()} />,
    estimateSize: 72,
  },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem", "block-size": "20rem" }}>
      <VirtualList {...args} />
    </Stack>
  ),
} satisfies Meta<typeof VirtualList<Delivery>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TenThousandRows: Story = {};

export const LoadsOlderRows: Story = {
  args: { startAt: "end" },
  render: (args) => {
    const [items, setItems] = createSignal(deliveries(9_951, 50));
    return (
      <Stack style={{ "inline-size": "22rem", "block-size": "20rem" }}>
        <VirtualList
          {...args}
          items={items()}
          onStartReached={() =>
            setItems((shown) => {
              const first = Number(shown[0]!.id);
              const count = Math.min(50, first - 1);
              return [...deliveries(first - count, count), ...shown];
            })
          }
        />
      </Stack>
    );
  },
};
