import type { Model, Scope } from "@culmen/core";

export const models: readonly Model[] = [
  {
    value: "swift",
    label: "Swift 2",
    provider: "North",
    description: "Quick responses to everyday questions",
    abilities: ["Images"],
  },
  {
    value: "deep",
    label: "Deep 2",
    provider: "North",
    description: "Hard problems that take longer",
    abilities: ["Images", "Web search"],
  },
  {
    value: "draft",
    label: "Draft",
    provider: "Harbor",
    description: "Writing and editing",
    abilities: ["Web search"],
  },
  {
    value: "small",
    label: "Small",
    provider: "This device",
    description: "Private and works offline",
  },
];

export const labels = new Map(models.map(({ value, label }) => [value, label]));

export const workspaces: readonly Scope[] = [
  { value: "acme", label: "Acme Inc", description: "Team plan" },
  { value: "personal", label: "Personal", description: "Only you" },
];

export interface Folder {
  id: string;
  label: string;
  chats: readonly { id: string; title: string; unread?: boolean }[];
}

export const folders: Readonly<Record<string, readonly Folder[]>> = {
  acme: [
    {
      id: "launch",
      label: "Launch",
      chats: [
        { id: "names", title: "Names for the export feature" },
        { id: "announcement", title: "Launch announcement, second draft" },
        { id: "pricing", title: "Questions about the new pricing" },
      ],
    },
    {
      id: "research",
      label: "Research",
      chats: [
        { id: "interviews", title: "Themes from the customer interviews", unread: true },
        { id: "survey", title: "Clean up the survey export" },
      ],
    },
  ],
  personal: [
    {
      id: "home",
      label: "Home",
      chats: [
        { id: "garden", title: "Plants for a dark balcony" },
        { id: "trip", title: "A week in Lisbon" },
      ],
    },
  ],
};

export const idsOf = (workspace: string) => folders[workspace]!.map(({ id }) => id);

export const answers: Record<string, readonly string[]> = {
  swift: [
    "**Take it with you.** It says what people gain, and it is short enough for a button.",
    "Export everything you made here, in the format you already use.",
  ],
  deep: [
    "I would pick a name that says what happens, because people look for it in a menu:\n\n- **Export** is the word they search for.\n- **Download a copy** makes clear that the original stays.\n\nKeep a playful name for the announcement.",
    "Your work leaves with you. Export a page or the whole project, open it in the tools you already have, and keep the original here.",
  ],
  draft: [
    "Three to try: **Pack up**, **Send out** and **Carry over**. The first is the friendliest.",
    "Pack up a page or a whole project and carry on in the tools you already use.",
  ],
  small: [
    "Call it **Export**. People already know the word.",
    "You can now export pages and projects.",
  ],
};

export interface Turn {
  id: string;
  question: string;
  models: readonly string[];
  round: number;
  used: string | null;
}

export const first: Turn = {
  id: "first",
  question: "What should we call the export feature? One or two words that fit on a button.",
  models: ["swift", "deep"],
  round: 0,
  used: "deep",
};
