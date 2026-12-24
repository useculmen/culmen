import type { ArtifactRow, PromptValue, Scope } from "@culmen/core";
import { globeIcon, terminalIcon } from "@culmen/icons";

export const workspaces = [
  { value: "acme", label: "Acme Inc", description: "Team plan" },
  { value: "personal", label: "Personal", description: "Only you" },
] as const satisfies readonly Scope[];

export type Workspace = (typeof workspaces)[number]["value"];

export const files = [
  { value: "retry.ts", label: "retry.ts", description: "src/retry.ts" },
  { value: "upload.ts", label: "upload.ts", description: "src/upload.ts" },
  { value: "sidebar.tsx", label: "sidebar.tsx", description: "src/sidebar.tsx" },
];

export const tools = [
  { id: "web", label: "Web search", icon: globeIcon, description: "Read pages on the web" },
  { id: "tests", label: "Run tests", icon: terminalIcon, description: "Run the project's tests" },
];

export const commands = [
  { value: "explain", label: "explain", description: "Explain a file" },
  { value: "test", label: "test", description: "Write tests for a file" },
  { value: "summarize", label: "summarize", description: "Summarize this chat" },
];

export const display = (value: PromptValue) =>
  value
    .map((part) =>
      typeof part === "string" ? part : `${part.type === "command" ? "/" : "@"}${part.label}`,
    )
    .join("")
    .trim();

export interface Turn {
  from: "user" | "assistant";
  text: string;
  tool?: string;
}

export interface Chat {
  id: string;
  workspace: Workspace;
  title: string;
  when: "Today" | "Earlier";
  turns: Turn[];
  artifact?: { row: ArtifactRow; language: string; code: Record<number, string> };
}

const firstRetry = `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await run();
    if (result.ok) return result;
  }
  throw new Error("The request failed after every attempt.");
}
`;

const retry = `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await run();
    if (result.ok) return result;
    await wait(2 ** attempt * 100);
  }
  throw new Error("The request failed after every attempt.");
}
`;

export const chats: Chat[] = [
  {
    id: "retry-helper",
    workspace: "acme",
    title: "Retry helper with backoff",
    when: "Today",
    turns: [
      { from: "user", text: "Write a retry helper that waits longer before each attempt." },
      {
        from: "assistant",
        tool: "write_file",
        text: "I wrote **retry.ts**. It stops after three attempts and doubles the wait each time. Open the artifact to read or copy it.",
      },
    ],
    artifact: {
      row: {
        id: "retry",
        title: "retry.ts",
        kind: "code",
        versions: [
          { version: 1, note: "First draft" },
          { version: 2, note: "Waits between attempts" },
        ],
      },
      language: "ts",
      code: { 1: firstRetry, 2: retry },
    },
  },
  {
    id: "release-notes",
    workspace: "acme",
    title: "Release notes for 2.4",
    when: "Today",
    turns: [
      { from: "user", text: "Summarize what changed in 2.4 for the release notes." },
      {
        from: "assistant",
        text: "- Uploads stop retrying after three attempts.\n- The sidebar keeps focus when it collapses.\n- Toasts are announced to screen readers.",
      },
    ],
  },
  {
    id: "offsite-agenda",
    workspace: "acme",
    title: "Offsite agenda ideas",
    when: "Earlier",
    turns: [
      { from: "user", text: "Suggest three sessions for a one-day team offsite." },
      {
        from: "assistant",
        text: "1. A roadmap review.\n2. A bug bash on the upload flow.\n3. An hour of open demos.",
      },
    ],
  },
  {
    id: "bread",
    workspace: "personal",
    title: "Bread that rises overnight",
    when: "Today",
    turns: [
      { from: "user", text: "How do I make bread that rises overnight?" },
      {
        from: "assistant",
        text: "Use a quarter of the usual yeast and leave the dough in the fridge for 12 hours. Bake it cold from the fridge.",
      },
    ],
  },
];

export const groups = ["Today", "Earlier"] as const;

export interface Place {
  chat: string;
  artifact: boolean;
}

export const fresh = "new";

export const home: Place = { chat: fresh, artifact: false };
