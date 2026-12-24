export interface Entry {
  id: string;
  author: string;
  time: string;
  text: string;
}

export interface Happening {
  id: string;
  who: string;
  what: string;
  channel: string;
  message: string;
  unread: boolean;
  saved: boolean;
}

export const channels: Readonly<Record<string, readonly Entry[]>> = {
  launch: [
    {
      id: "page",
      author: "Grace Lin",
      time: "2025-10-13T15:20:00",
      text: "The launch page is ready to read. **Please comment by Tuesday evening.**",
    },
    {
      id: "date",
      author: "Ada Lindqvist",
      time: "2025-10-14T09:12:00",
      text: "@You can we ship the retry fix on Thursday with the settings page, or should it go out alone today?",
    },
    {
      id: "tickets",
      author: "Omar Haddad",
      time: "2025-10-14T09:48:00",
      text: "Support has eleven open tickets that it would close.",
    },
  ],
  support: [
    {
      id: "steps",
      author: "You",
      time: "2025-10-13T11:02:00",
      text: "To send a failed file again, open **Uploads**, choose the file and press **Try again**.",
    },
    {
      id: "steps-reply",
      author: "Support agent",
      time: "2025-10-13T11:03:00",
      text: "I have added these steps to the help page, and sent them to the four people who asked this week.",
    },
  ],
  design: [
    {
      id: "empty",
      author: "Grace Lin",
      time: "2025-10-10T16:40:00",
      text: "New drawings for the empty list. The second one says what to do next, so I would take that.",
    },
  ],
};

export const happenings: readonly Happening[] = [
  {
    id: "mention",
    who: "Ada Lindqvist",
    what: "mentioned you",
    channel: "launch",
    message: "date",
    unread: false,
    saved: false,
  },
  {
    id: "reply",
    who: "Support agent",
    what: "replied to you",
    channel: "support",
    message: "steps-reply",
    unread: true,
    saved: true,
  },
  {
    id: "drawings",
    who: "Grace Lin",
    what: "asked for your review",
    channel: "design",
    message: "empty",
    unread: false,
    saved: true,
  },
];

export const messageOf = ({ channel, message }: Happening) =>
  channels[channel]!.find(({ id }) => id === message)!;

export const shortTime = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

export const plain = (text: string) => text.replaceAll("**", "");
