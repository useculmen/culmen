import "@culmen/css/pagination.css";
import spec from "@culmen/core/specs/pagination";
import { For, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Pagination } from "./pagination.tsx";

const meta = {
  title: "Core/Pagination",
  component: Pagination.Root,
  parameters: { spec },
  args: { pageCount: 10 },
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
  args: { defaultPage: 5 },
  render: (args) => (
    <Pagination.Root {...args}>
      <Pagination.List>
        {(state) => (
          <>
            <Pagination.Item>
              <Pagination.First />
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Previous />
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
              <Pagination.Next />
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Last />
            </Pagination.Item>
          </>
        )}
      </Pagination.List>
    </Pagination.Root>
  ),
};
