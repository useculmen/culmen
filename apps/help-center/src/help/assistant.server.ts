import { findArticles } from "./articles.server.ts";

export type AnswerEvent =
  | { type: "search"; query: string; found?: number }
  | { type: "text"; text: string }
  | { type: "sources"; articles: { id: string; title: string }[] }
  | { type: "request"; text: string };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const wantsPerson = /\b(person|human|support|someone|team)\b/i;

async function* write(text: string): AsyncGenerator<AnswerEvent> {
  for (const part of text.match(/[\s\S]{1,8}/g) ?? []) {
    await wait(40);
    yield { type: "text", text: part };
  }
}

const firstSteps = (body: string) =>
  body
    .split(/\n\n(?=## )/)
    .slice(0, 2)
    .join("\n\n");

export async function* answerTo(question: string): AsyncGenerator<AnswerEvent> {
  if (wantsPerson.test(question)) {
    yield* write("I can pass this on to our support team. They answer by email within a day.");
    yield { type: "request", text: question };
    return;
  }
  yield { type: "search", query: question };
  await wait(600);
  const found = findArticles(question);
  yield { type: "search", query: question, found: found.length };
  const [best] = found;
  if (!best) {
    yield* write("I found no article about that. Try other words, or ask me for a person.");
    return;
  }
  yield* write(firstSteps(best.body));
  yield {
    type: "sources",
    articles: found.slice(0, 3).map(({ id, title }) => ({ id, title })),
  };
}
