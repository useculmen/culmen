export const answer = `Follow new output only while the reader is at the bottom.

- Keep the scroll position when they scroll up to read.
- Show a **Jump to latest** button once they are away from the end.`;

export const sources = [
  {
    title: "Scroll anchoring",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor",
  },
  { title: "Feed pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/feed/" },
];

export const pages = [
  { value: "conversation", label: "Conversation", description: "Components" },
  { value: "streaming", label: "Streaming replies", description: "Guides" },
];

export interface PromptVersion {
  prompt: string;
  response: string;
}
