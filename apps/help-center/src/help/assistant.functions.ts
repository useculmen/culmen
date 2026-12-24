import { createServerFn } from "@tanstack/react-start";
import { answerTo } from "./assistant.server.ts";
import { textOf } from "./text.ts";

export const longestQuestion = 2000;

export const askAssistant = createServerFn({ method: "POST" })
  .validator((question: string) => textOf(question).slice(0, longestQuestion))
  .handler(async function* ({ data }) {
    yield* answerTo(data);
  });
