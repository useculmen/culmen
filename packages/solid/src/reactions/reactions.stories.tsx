import "@culmen/css/button.css";
import "@culmen/css/message.css";
import "@culmen/css/reactions.css";
import "@culmen/css/stack.css";
import type { Reaction, ReactionChange } from "@culmen/core";
import spec from "@culmen/core/specs/reactions";
import { createSignal, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { Reactions } from "./reactions.tsx";

const change = (reactions: readonly Reaction[], { emoji, label, reacted }: ReactionChange) => {
  const known = reactions.some((reaction) => reaction.emoji === emoji);
  const next = known ? reactions : [...reactions, { emoji, ...(label && { label }), by: [] }];
  return next
    .map((reaction) => (reaction.emoji === emoji ? { ...reaction, mine: reacted } : reaction))
    .filter(({ by, mine }) => by.length > 0 || mine);
};

const meta = {
  title: "Components/Conversation/Reactions",
  component: Reactions,
  parameters: { spec },
  args: {
    reactions: [
      { emoji: "👍", by: ["Ada Reyes", "Ben Ito"], mine: true },
      { emoji: "👀", by: ["Docs assistant"] },
    ],
  },
  render: (args) => {
    const [reactions, setReactions] = createSignal<readonly Reaction[]>(
      untrack(() => args.reactions),
    );
    return (
      <Reactions
        {...args}
        reactions={reactions()}
        onReact={(reaction) => setReactions((current) => change(current, reaction))}
      />
    );
  },
} satisfies Meta<typeof Reactions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AnyEmoji: Story = { args: { anyEmoji: true } };

export const ReadOnly: Story = { render: (args) => <Reactions {...args} /> };

const steps = ["👀", "⏳", "✅"];

export const AgentProgress: Story = {
  render: () => {
    const [step, setStep] = createSignal(1);
    const [mine, setMine] = createSignal<readonly Reaction[]>([]);
    return (
      <Stack gap="4" style={{ "inline-size": "min(24rem, 100%)" }}>
        <Message from="user" author="You">
          Rename the retry setting and update every page that mentions it.
          <Reactions reactions={[{ emoji: steps[step()]!, by: ["Docs assistant"] }]} />
        </Message>
        <Message author="Docs assistant">
          I found nine pages. I am changing them now.
          <Reactions
            reactions={mine()}
            onReact={(reaction) => setMine((current) => change(current, reaction))}
          />
        </Message>
        <Button
          variant="outline"
          size="sm"
          style={{ "align-self": "start" }}
          onClick={() => setStep((current) => (current + 1) % steps.length)}
        >
          Move the agent on
        </Button>
      </Stack>
    );
  },
};
