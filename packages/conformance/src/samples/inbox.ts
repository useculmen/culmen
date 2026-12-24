import type { Scope } from "@culmen/core";

export const accounts = [
  { value: "work", label: "Work", description: "sam@acme.example" },
  { value: "personal", label: "Personal", description: "sam@home.example" },
] as const satisfies readonly Scope[];

export type Account = (typeof accounts)[number]["value"];

export const folders = [
  { value: "inbox", label: "Inbox", icon: "inbox" },
  { value: "archive", label: "Archive", icon: "archive" },
] as const;

export type Folder = (typeof folders)[number]["value"];

export interface Conversation {
  id: string;
  account: Account;
  from: string;
  subject: string;
  time: string;
  folder: Folder;
  unread: boolean;
  body: string[];
}

export const conversations: Conversation[] = [
  {
    id: "launch-date",
    account: "work",
    from: "Grace Lin",
    subject: "Launch date for the retry fix",
    time: "09:12",
    folder: "inbox",
    unread: true,
    body: [
      "The retry fix passed review this morning. Can we ship it on Thursday with the settings page, or should it go out alone today?",
      "Support has eleven open tickets that it would close.",
    ],
  },
  {
    id: "invoice",
    account: "work",
    from: "Omar Haddad",
    subject: "Invoice 2041 is ready",
    time: "08:40",
    folder: "inbox",
    unread: true,
    body: ["The March invoice is attached. It is due on the 30th."],
  },
  {
    id: "review",
    account: "work",
    from: "Lena Fischer",
    subject: "Review request: sidebar focus",
    time: "Yesterday",
    folder: "inbox",
    unread: false,
    body: ["I moved focus to the trigger when the sidebar collapses. Could you take a look?"],
  },
  {
    id: "offsite",
    account: "work",
    from: "Ada Okafor",
    subject: "Offsite agenda",
    time: "Monday",
    folder: "inbox",
    unread: false,
    body: ["Here is the draft agenda for the offsite. Add topics by Friday."],
  },
  {
    id: "welcome",
    account: "work",
    from: "Culmen",
    subject: "Welcome to the workspace",
    time: "Mar 2",
    folder: "archive",
    unread: false,
    body: ["Your workspace is ready. Invite your team to get started."],
  },
  {
    id: "keys",
    account: "personal",
    from: "Mona Castillo",
    subject: "Spare keys",
    time: "08:15",
    folder: "inbox",
    unread: true,
    body: ["I left the spare keys with your neighbor. Thank you for the plants!"],
  },
  {
    id: "tickets",
    account: "personal",
    from: "City Theater",
    subject: "Your tickets for Saturday",
    time: "Yesterday",
    folder: "inbox",
    unread: false,
    body: ["Two seats in row F. The doors open at 19:00."],
  },
];

export interface Place {
  folder: Folder;
  conversation: string | null;
  query: string;
}

export const rowId = (id: string) => `conversation-${id}`;
