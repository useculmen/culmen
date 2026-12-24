import type { ChatMessage, MessagePart, Model } from "@culmen/core";

export const models: readonly Model[] = [
  {
    value: "swift",
    label: "Swift 2",
    provider: "North",
    description: "Quick responses to everyday questions",
    abilities: ["Web search"],
  },
  {
    value: "deep",
    label: "Deep 2",
    provider: "North",
    description: "Hard problems that take longer",
    abilities: ["Reasoning", "Web search"],
  },
  {
    value: "draft",
    label: "Draft",
    provider: "Harbor",
    description: "Writing and editing",
  },
  {
    value: "small",
    label: "Small",
    provider: "This device",
    description: "Private and works offline",
  },
];

export const modelName = (value: string) =>
  models.find((model) => model.value === value)?.label ?? value;

export interface ModelRequest {
  model: string;
  messages: readonly ChatMessage[];
  useWeb: boolean;
  signal: AbortSignal;
}

export type AskModel = (request: ModelRequest) => AsyncIterable<MessagePart[]>;
