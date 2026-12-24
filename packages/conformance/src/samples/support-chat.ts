import type { ChatWidgetView, Source } from "@culmen/core";

export interface SupportMessage {
  id: string;
  author: string;
  text: string;
  sources?: readonly Source[];
}

export interface SupportConversation {
  id: string;
  title: string;
  messages: readonly SupportMessage[];
}

export interface SupportStart {
  open: boolean;
  view?: ChatWidgetView;
  conversation?: string;
}

export const customer = "You";

const assistant = "Assistant";

export const person = "Mira Olsen";

export const suggestions = [
  "Can I still change the address?",
  "How do returns work?",
  "I want to talk to a person",
];

export const order = [
  { term: "Placed", details: "December 21, 2026" },
  { term: "Delivery", details: "Thursday, December 31" },
  { term: "Ships to", details: "14 Harbor Street, Portland" },
  { term: "Total", details: "$184.00" },
];

const deliverySource: Source = {
  id: "delivery-times",
  title: "Delivery times",
  url: "https://example.com/help/delivery-times",
};

const returnsSource: Source = {
  id: "returns",
  title: "Returns and refunds",
  url: "https://example.com/help/returns",
};

export const firstConversations: readonly SupportConversation[] = [
  {
    id: "delivery",
    title: "Where is my order?",
    messages: [
      { id: "delivery-1", author: customer, text: "Where is order 2841?" },
      {
        id: "delivery-2",
        author: assistant,
        text: "It left our warehouse this morning and should arrive on **Thursday, December 31**.\n\n- The carrier sends you a text with a two-hour window.\n- You can change the address until it is out for delivery.",
        sources: [deliverySource],
      },
    ],
  },
  {
    id: "invoice",
    title: "Invoice for November",
    messages: [
      { id: "invoice-1", author: customer, text: "Can you send me the invoice for November?" },
      { id: "invoice-2", author: assistant, text: "Done. It is in your inbox now." },
    ],
  },
];

export const replyTo = (question: string): Omit<SupportMessage, "id"> => {
  if (/person|human|someone/i.test(question))
    return {
      author: person,
      text: "Hi, this is Mira from the support team. I have read the conversation so far. What can I do for you?",
    };
  if (/return|refund/i.test(question))
    return {
      author: assistant,
      text: "You can send anything back within **30 days**. Print the label from the order page, and we refund you within three days after the parcel arrives.",
      sources: [returnsSource],
    };
  return {
    author: assistant,
    text: "Yes, until the parcel is out for delivery. Open the order, choose **Change address** and save. The delivery day stays the same.",
    sources: [deliverySource],
  };
};

export const withMessage = (
  conversations: readonly SupportConversation[],
  id: string,
  message: SupportMessage,
): readonly SupportConversation[] => {
  const known = conversations.find((conversation) => conversation.id === id);
  if (!known) return [{ id, title: message.text, messages: [message] }, ...conversations];
  const isNew = known.messages.every((other) => other.id !== message.id);
  const messages = isNew
    ? [...known.messages, message]
    : known.messages.map((other) => (other.id === message.id ? message : other));
  return conversations.map((other) => (other === known ? { ...known, messages } : other));
};

export function writeReply(
  question: string,
  id: string,
  onWrite: (message: SupportMessage, isDone: boolean) => void,
) {
  const { sources, ...reply } = replyTo(question);
  const words = reply.text.split(/(?<= )/);
  let count = 0;
  const timer = setInterval(() => {
    count += 1;
    const isDone = count >= words.length;
    const text = words.slice(0, count).join("");
    onWrite({ ...reply, id, text, ...(isDone && sources ? { sources } : {}) }, isDone);
    if (isDone) clearInterval(timer);
  }, 60);
  return () => clearInterval(timer);
}
