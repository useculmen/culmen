import type { CommentThread } from "@culmen/core";
import { yjsPeople, yjsText } from "@culmen/core/adapters/yjs";
import type { DocumentChange, DocumentComment, DocumentPlace } from "@culmen/core/engines/document";
import type { Actor } from "@culmen/core/engines/runs";
import { openPlaces, type Place } from "./together.ts";

export const documentText = `# Launch plan

Open the new checkout to *every* customer, in **three steps**. The numbers come from the [pilot report](https://example.com/pilot).

## Steps

1. Turn it on for staff
2. Turn it on for one customer in ten
3. Turn it on for everyone

## Before the first step

- [x] Card payments work in test mode
- [ ] Support has read the new help page
- [ ] The old checkout can come back with \`checkout.legacy\`

| Week | Customers | Owner |
| --- | ---: | --- |
| 1 | 40 | Priya |
| 2 | 3,200 | Tom |
| 3 | 31,000 | Priya |

> Stop if more than 2 in 100 payments fail.

\`\`\`sh
checkout enable --customers 10%
\`\`\`
`;

const by = { kind: "agent", id: "planner", name: "Planner" } as const;

export const documentChanges: readonly DocumentChange[] = [
  {
    id: "steps",
    before: "2. Turn it on for one customer in ten",
    after: "2. Turn it on for one customer in ten, and wait two full days",
    label: "Leave time to see card refusals",
    by,
  },
  {
    id: "row",
    before: "| 3 | 31,000 | Priya |",
    after: "| 3 | 16,000 | Priya |\n| 4 | 31,000 | Tom |",
    label: "Add a week at half of the customers",
    by,
  },
  {
    id: "limit",
    before: "> Stop if more than 2 in 100 payments fail.",
    after:
      "> Stop if more than 1 in 100 payments fail.\n\nThe pilot had 4 failures in 1,000 payments.",
    label: "Use the limit from the pilot",
    by,
  },
];

export const documentComments: readonly DocumentComment[] = [
  { id: "tenth", quote: "one customer in ten" },
  { id: "numbers", quote: "2 in 100 payments" },
];

export const documentThreads: readonly CommentThread[] = [
  {
    id: "tenth",
    about: "one customer in ten",
    comments: [
      { id: "size", author: "Tom", time: "10:12", body: "Is that enough to see card refusals?" },
      { id: "enough", author: "Priya", time: "10:15", body: "It was in the pilot." },
    ],
  },
  {
    id: "numbers",
    about: "2 in 100 payments",
    comments: [
      {
        id: "stricter",
        author: "Priya",
        time: "10:20",
        body: "[@Planner](mention:planner) what was it in the pilot?",
      },
      {
        id: "pilot",
        author: "Planner",
        agent: true,
        time: "10:21",
        body: "4 failures in 1,000 payments, so 1 in 100 would still leave room.",
      },
    ],
  },
];

const editors: readonly Actor[] = [
  { kind: "person", id: "you", name: "You" },
  { kind: "person", id: "tom", name: "Tom" },
  { kind: "agent", id: "planner", name: "Planner" },
];

const editDocument = ({ doc, awareness }: Place, editor: Actor) => {
  const shared = yjsText(doc.getText("document"), { groupWithin: 0 });
  const people = yjsPeople<DocumentPlace>(awareness, editor, { tellEvery: 0 });
  return {
    shared,
    people,
    pointAt: (words: string, isSelected = false) => {
      const start = shared.read().indexOf(words);
      const head = shared.placeAt(start + words.length);
      people.moveTo({ anchor: isSelected ? shared.placeAt(start) : head, head });
    },
  };
};

export const openDocument = (text: string) => {
  const { places, ...line } = openPlaces(editors.length);
  const [you, tom, planner] = places.map((place, index) => editDocument(place, editors[index]!));
  you!.shared.write(text, { by: { kind: "app", id: "sample" } });
  return { ...line, you: you!, tom: tom!, planner: planner! };
};

export const openEditedDocument = () => {
  const opened = openDocument(documentText);
  opened.tom.pointAt("one customer in ten", true);
  opened.planner.pointAt("Support has read the new help page");
  return opened;
};
