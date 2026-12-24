import {
  isSameDay,
  type PromptOption,
  type Reaction,
  type ReactionChange,
  type Scope,
} from "@culmen/core";

const people = [
  { name: "Ada Lindqvist", presence: "online" },
  { name: "Omar Haddad", presence: "away" },
  { name: "Grace Lin", presence: "busy" },
  { name: "Release agent", presence: "online" },
] as const;

export type Person = (typeof people)[number]["name"] | "You";

export const presences = new Map<Person, (typeof people)[number]["presence"]>(
  people.map(({ name, presence }) => [name, presence]),
);

export interface Entry {
  id: string;
  author: Person;
  time: number;
  text: string;
  edited?: boolean;
  link?: { href: string; title: string; description: string };
  reactions?: readonly Reaction[];
  replies?: readonly Entry[];
}

const minute = 60_000;

const at = (day: number, hour: number, minutes: number) =>
  new Date(2025, 9, day, hour, minutes).getTime();

const chatter = [
  "The nightly build is green again.",
  "I moved the export fix to next week. It needs a design first.",
  "Thanks, that explains it.",
  "Can we keep the old address working for a month? Some people have it in their bookmarks.",
  "Yes. I will add the redirect today.",
];

const pageSize = 40;

export const older = (page: number): Entry[] =>
  Array.from({ length: pageSize }, (_, index) => {
    const position = page * pageSize + (pageSize - index);
    return {
      id: `older-${position}`,
      author: people[(position >> 1) % 3]!.name,
      time: at(10, 17, 0) - position * 47 * minute,
      text: chatter[position % chatter.length]!,
    };
  });

const recent: Entry[] = [
  {
    id: "plan",
    author: "Grace Lin",
    time: at(13, 15, 20),
    text: "The launch page is ready to read. **Please comment by Tuesday evening.**",
    link: {
      href: "https://example.com/launch",
      title: "Uploads that finish",
      description: "Files keep going when the connection drops. Here is how it works.",
    },
    reactions: [{ emoji: "👀", label: "Seen", by: ["Ada Lindqvist", "Omar Haddad"] }],
  },
  {
    id: "staging",
    author: "Ada Lindqvist",
    time: at(14, 9, 5),
    text: "The upload retry is on staging. Can someone try it with a slow connection?",
    edited: true,
    reactions: [
      { emoji: "✅", label: "Done", by: ["Release agent"] },
      { emoji: "👍", label: "OK", by: ["Grace Lin"], mine: true },
    ],
    replies: [
      {
        id: "staging-1",
        author: "Release agent",
        time: at(14, 9, 6),
        text: "On it. I will upload 40 files at 200 kB/s and report here.",
      },
      {
        id: "staging-2",
        author: "Release agent",
        time: at(14, 9, 31),
        text: "All 40 files arrived. 6 needed a second attempt and 1 needed a third.\n\n| Attempt | Files |\n| --- | ---: |\n| First | 33 |\n| Second | 6 |\n| Third | 1 |",
        reactions: [{ emoji: "❤️", label: "Thanks", by: ["Ada Lindqvist"] }],
      },
    ],
  },
  {
    id: "waits",
    author: "Ada Lindqvist",
    time: at(14, 9, 6),
    text: "It waits longer after each attempt, and gives up after `3`.",
  },
  {
    id: "support",
    author: "Omar Haddad",
    time: at(14, 9, 48),
    text: "Support has eleven open tickets that this would close. [@Grace Lin](mention:Grace Lin) when can we tell people?",
  },
];

const orders: Entry[] = [
  {
    id: "late",
    author: "Omar Haddad",
    time: at(14, 8, 40),
    text: "Three orders to Porto are a day late. The carrier says they arrive tomorrow.",
  },
  {
    id: "told",
    author: "Grace Lin",
    time: at(14, 8, 52),
    text: "I have written to all three customers.",
    reactions: [{ emoji: "👍", label: "OK", by: ["Omar Haddad"] }],
  },
];

export interface Workspace extends Scope {
  channels: readonly [string, ...string[]];
  people: readonly (typeof people)[number][];
  members: number;
  entries: readonly Entry[];
  hasOlder: boolean;
}

export const workspaces: readonly [Workspace, ...Workspace[]] = [
  {
    value: "acme",
    label: "Acme Inc",
    description: "48 members",
    channels: ["launch", "support", "design"],
    people,
    members: 12,
    entries: [...older(0), ...recent],
    hasOlder: true,
  },
  {
    value: "northwind",
    label: "Northwind",
    description: "9 members",
    channels: ["orders", "returns"],
    people: people.filter(({ name }) => name === "Omar Haddad" || name === "Grace Lin"),
    members: 5,
    entries: orders,
    hasOlder: false,
  },
];

export const options: readonly PromptOption[] = people.map(({ name }) => ({
  value: name,
  label: name,
}));

export const continues = (entry: Entry, before: Entry | undefined) =>
  before !== undefined &&
  before.author === entry.author &&
  !before.replies &&
  isSameDay(before.time, entry.time) &&
  entry.time - before.time < 5 * minute;

const react = (reactions: readonly Reaction[], { emoji, label, reacted }: ReactionChange) => {
  const known = reactions.find((reaction) => reaction.emoji === emoji);
  if (!known) return [...reactions, { emoji, ...(label && { label }), by: [], mine: true }];
  return reactions
    .map((reaction) => (reaction === known ? { ...known, mine: reacted } : reaction))
    .filter(({ by, mine }) => by.length > 0 || mine);
};

export const reactTo = (entry: Entry, reaction: ReactionChange) => ({
  ...entry,
  reactions: react(entry.reactions ?? [], reaction),
});

export const plain = (text: string) => text.replaceAll(/\[(@[^\]]+)\]\([^)]*\)/g, "$1");

export const describe = (entry: Entry) => `${entry.author}: ${plain(entry.text)}`;
