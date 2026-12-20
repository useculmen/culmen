import "@culmen/css/pagination.css";
import spec from "@culmen/core/specs/pagination";
import { For, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Pagination } from "./pagination.tsx";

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
            <For each={state.items}>
              {(entry) => (
                <Pagination.Item>
                  <Show when={typeof entry === "number"} fallback={<Pagination.Ellipsis />}>
                    <Pagination.Link page={entry as number} />
                  </Show>
                </Pagination.Item>
              )}
            </For>
            <Pagination.Item>
              <Pagination.Last />
            </Pagination.Item>
          </>
        )}
      </Pagination.List>
    </Pagination.Root>
  ),
};
