import "@culmen/css/pagination.css";
import spec from "@culmen/core/specs/pagination";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pagination } from "./index.ts";

const meta = {
  title: "Components/Navigation/Pagination",
  component: Pagination.Root,
  parameters: { spec },
  args: { pageCount: 10, siblings: 0 },
  render: (args) => (
    <Pagination.Root {...args}>
      <Pagination.List />
    </Pagination.Root>
  ),
} satisfies Meta<typeof Pagination.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FirstPage: Story = {};

export const MiddlePage: Story = { args: { defaultPage: 5 } };

export const FirstAndLastSteps: Story = {
  args: { pageCount: 5, defaultPage: 3 },
  render: (args) => (
    <Pagination.Root {...args}>
      <Pagination.List>
        {(state) => (
          <>
            <Pagination.Item>
              <Pagination.First />
            </Pagination.Item>
            {state.items.map((entry) => (
              <Pagination.Item key={entry}>
                {typeof entry === "number" ? (
                  <Pagination.Link page={entry} />
                ) : (
                  <Pagination.Ellipsis />
                )}
              </Pagination.Item>
            ))}
            <Pagination.Item>
              <Pagination.Last />
            </Pagination.Item>
          </>
        )}
      </Pagination.List>
    </Pagination.Root>
  ),
};
