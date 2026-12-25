import { expect, test } from "vitest";
import { chatWidgetNews } from "./chat-widget.ts";

const closed = { isOpen: false, unread: 1, greeting: undefined, unreadText: "1 unread message" };

test("announces a higher count only while the panel is closed", () => {
  const first = chatWidgetNews(undefined, closed);
  expect(first.says).toBe("");
  const more = { ...closed, unread: 2, unreadText: "2 unread messages" };
  const second = chatWidgetNews(first, more);
  expect(second.says).toBe("2 unread messages");
  expect(chatWidgetNews(second, more).says).toBe("2 unread messages");
  expect(chatWidgetNews(second, closed).says).toBe("");
  expect(chatWidgetNews(first, { ...more, isOpen: true }).says).toBe("");
});
