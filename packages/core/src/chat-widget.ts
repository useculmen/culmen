export const chatWidgetViews = ["corner", "large", "side"] as const;

export type ChatWidgetView = (typeof chatWidgetViews)[number];

export type ChatWidgetOpenReason =
  | "trigger-press"
  | "greeting-press"
  | "close-press"
  | "escape-key";

const mostUnread = 9;

export const unreadBadge = (count: number, locale?: string) => {
  const number = new Intl.NumberFormat(locale);
  return count > mostUnread ? `${number.format(mostUnread)}+` : number.format(count);
};

export interface ChatWidgetNews {
  unread: number;
  greeting: string | undefined;
  says: string;
}

export function chatWidgetNews(
  last: ChatWidgetNews | undefined,
  now: { isOpen: boolean; unread: number; greeting: string | undefined; unreadText: string },
): ChatWidgetNews {
  const { isOpen, unread, greeting, unreadText } = now;
  const says = () => {
    if (isOpen || !last) return "";
    if (greeting && greeting !== last.greeting) return greeting;
    if (unread > last.unread) return unreadText;
    return unread < last.unread || last.greeting !== greeting ? "" : last.says;
  };
  return { unread, greeting, says: says() };
}
