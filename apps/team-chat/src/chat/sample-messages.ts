import type { Entry, Person, Place } from "./chat.ts";

export const people: readonly Person[] = [
  { id: "mona", name: "Mona Reyes", presence: "online" },
  { id: "ada", name: "Ada Lindqvist", presence: "online" },
  { id: "omar", name: "Omar Haddad", presence: "away" },
  { id: "grace", name: "Grace Lin", presence: "busy" },
  { id: "release", name: "Release agent", presence: "online", isAgent: true },
  { id: "support-agent", name: "Support agent", presence: "online", isAgent: true },
];

export const places: readonly Place[] = [
  {
    id: "launch",
    kind: "channel",
    name: "launch",
    topic: "Everything for the uploads launch",
    people: ["mona", "ada", "omar", "grace", "release"],
  },
  {
    id: "support",
    kind: "channel",
    name: "support",
    topic: "What customers ask, and who answers",
    people: ["mona", "omar", "grace", "support-agent"],
  },
  {
    id: "design",
    kind: "channel",
    name: "design",
    topic: "Drawings to look at",
    people: ["mona", "ada", "grace"],
  },
  ...people
    .filter(({ id }) => id !== "mona")
    .map(({ id, name }): Place => ({ id: `with-${id}`, kind: "person", name, people: [id] })),
];

const minute = 60_000;
const hour = 60 * minute;

const chatter = [
  "The nightly build is green again.",
  "I moved the export fix to next week. It needs a design first.",
  "Thanks, that explains it.",
  "Can we keep the old address working for a month? Some people have it in their bookmarks.",
  "Yes. I will add the redirect today.",
];

const earlier = (now: number): Entry[] =>
  Array.from({ length: 160 }, (_, index) => {
    const position = 160 - index;
    return {
      id: `earlier-${position}`,
      author: ["ada", "omar", "grace"][(position >> 1) % 3]!,
      time: now - 30 * hour - position * 47 * minute,
      text: chatter[position % chatter.length]!,
    };
  });

export const messagesAt = (now: number): Record<string, Entry[]> => ({
  launch: [
    ...earlier(now),
    {
      id: "page",
      author: "grace",
      time: now - 26 * hour,
      text: "The launch page is ready to read. **Please comment by tomorrow evening.**",
      link: {
        href: "https://example.com/launch",
        title: "Uploads that finish",
        description: "Files keep going when the connection drops. Here is how it works.",
      },
      reactions: [{ emoji: "👀", label: "Seen", by: ["Ada Lindqvist", "Omar Haddad"] }],
    },
    {
      id: "staging",
      author: "ada",
      time: now - 80 * minute,
      text: "The upload retry is on staging. Can someone try it with a slow connection?",
      edited: true,
      reactions: [
        { emoji: "✅", label: "Done", by: ["Release agent"] },
        { emoji: "👍", label: "OK", by: ["Grace Lin"], mine: true },
      ],
      replies: [
        {
          id: "staging-1",
          author: "release",
          time: now - 79 * minute,
          text: "On it. I will upload 40 files at 200 kB/s and report here.",
        },
        {
          id: "staging-2",
          author: "release",
          time: now - 54 * minute,
          text: "All 40 files arrived. 6 needed a second attempt and 1 needed a third.\n\n| Attempt | Files |\n| --- | ---: |\n| First | 33 |\n| Second | 6 |\n| Third | 1 |",
          reactions: [{ emoji: "❤️", label: "Thanks", by: ["Ada Lindqvist"] }],
        },
      ],
    },
    {
      id: "waits",
      author: "ada",
      time: now - 78 * minute,
      text: "It waits longer after each attempt, and gives up after `3`.",
    },
    {
      id: "when",
      author: "omar",
      time: now - 37 * minute,
      text: "Support has eleven open tickets that this would close. [@Mona Reyes](mention:mona) when can we tell people?",
    },
    {
      id: "publish",
      author: "release",
      time: now - 12 * minute,
      text: "Every check passes on version 4.2, and the page has no open comments.",
      request: {
        title: "Publish the launch page?",
        action: "Publish “Uploads that finish” on example.com, and post it in #support.",
      },
    },
  ],
  support: [
    {
      id: "steps",
      author: "mona",
      time: now - 28 * hour,
      text: "To send a failed file again, open **Uploads**, choose the file and press **Try again**.",
      replies: [
        {
          id: "steps-1",
          author: "support-agent",
          time: now - 28 * hour + minute,
          text: "I have added these steps to the help page, and sent them to the four people who asked this week.",
        },
      ],
    },
    {
      id: "invoice",
      author: "omar",
      time: now - 41 * minute,
      text: "Two people ask why their invoice has a line for removed seats. Do we have a page for that?",
    },
    {
      id: "invoice-page",
      author: "support-agent",
      time: now - 40 * minute,
      text: "Yes, “Find and read an invoice”. I have sent it to both.",
    },
  ],
  design: [
    {
      id: "empty",
      author: "grace",
      time: now - 5 * hour,
      text: "New drawings for the empty list. The second one says what to do next, so I would take that.",
    },
  ],
  "with-ada": [
    {
      id: "lunch",
      author: "ada",
      time: now - 3 * hour,
      text: "Do you have ten minutes after lunch? I want to show you the retry screen.",
    },
    { id: "lunch-yes", author: "mona", time: now - 3 * hour + 4 * minute, text: "Yes, at two." },
  ],
});
