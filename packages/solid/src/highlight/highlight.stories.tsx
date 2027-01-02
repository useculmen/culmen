import "@culmen/css/highlight.css";
import "@culmen/css/item.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import "@culmen/css/text.css";
import { findMatches } from "@culmen/core";
import spec from "@culmen/core/specs/highlight";
import { createSignal, For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Item } from "../item/item.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Highlight } from "./highlight.tsx";

const meta = {
  title: "Components/Data display/Highlight",
  component: Highlight,
  parameters: { spec },
  args: { text: "Retry the upload after a timeout", query: "upload" },
  render: (args) => (
    <Text>
      <Highlight {...args} />
    </Text>
  ),
} satisfies Meta<typeof Highlight>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Phrase: Story = {
  args: { text: "The retry waits before the next retry waits longer", query: ["next retry"] },
};

const chats = [
  { title: "Upload retries", description: "The client gives up after one try, so add a second." },
  {
    title: "Café menu",
    description: "Two columns on a wide screen, with the prices on the right.",
  },
  { title: "Release notes", description: "Say that uploads now continue after a lost connection." },
];

export const SearchResults: Story = {
  render: () => {
    const [query, setQuery] = createSignal("upload");
    const results = () =>
      chats.filter(
        ({ title, description }) =>
          query().trim() === "" || findMatches(`${title}\n${description}`, query()).length > 0,
      );
    return (
      <Stack gap="4" style={{ "inline-size": "24rem" }}>
        <TextField label="Search chats" value={query()} onValueChange={setQuery} />
        <For each={results()}>
          {(chat) => (
            <Item
              title={<Highlight text={chat.title} query={query()} />}
              description={<Highlight text={chat.description} query={query()} />}
            />
          )}
        </For>
      </Stack>
    );
  },
};
