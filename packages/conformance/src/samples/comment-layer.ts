import type { CommentThread } from "@culmen/core";

export const screenFigures = [
  { id: "unpaid", label: "Unpaid", value: "$9,600" },
  { id: "late", label: "Late", value: "$5,400" },
  { id: "paid", label: "Paid this month", value: "$8,120" },
];

export const screenInvoices = [
  { id: "INV-1042", customer: "Northwind", total: "$5,400" },
  { id: "INV-1043", customer: "Contoso", total: "$1,250" },
  { id: "INV-1044", customer: "Fabrikam", total: "$8,120" },
];

export const screenThreads: readonly CommentThread[] = [
  {
    id: "rename",
    target: "new",
    about: "New invoice button",
    note: "Change to review",
    comments: [
      {
        id: "ask",
        author: "Ben Ito",
        time: "10:31",
        body: "[@Design agent](mention:agent) our other screens all say Create. Can you match them?",
      },
      {
        id: "offer",
        author: "Design agent",
        agent: true,
        time: "10:32",
        body: "Here is the label the other screens use.",
      },
    ],
  },
  {
    id: "stand-out",
    target: "late",
    about: "Late figure",
    comments: [
      {
        id: "first",
        author: "Maya Chen",
        time: "10:24",
        body: "Can we make this stand out? It's the number people look for first.",
      },
    ],
  },
  {
    id: "wrong-total",
    target: "INV-1043",
    about: "Invoice INV-1043",
    unread: true,
    comments: [{ id: "check", author: "Sam Reyes", time: "10:40", body: "Is this total right?" }],
  },
];
