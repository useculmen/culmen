import { createServerFn } from "@tanstack/react-start";
import { receive } from "./support.server.ts";
import type { SupportMessage } from "./support.ts";
import { textOf } from "./text.ts";

export const sendToSupport = createServerFn({ method: "POST" })
  .validator((message: SupportMessage): SupportMessage => ({
    email: textOf(message?.email),
    topic: textOf(message?.topic),
    text: textOf(message?.text),
  }))
  .handler(({ data }) => receive(data));
