import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { generativeMarkdownFixture } from "../generative-markdown-fixture.ts";

export interface Turn {
  id: number;
  question: string;
  answer: string;
  length: number;
  app?: boolean;
}

export const plans = "Which plan fits my team?";
export const weather = "What is the weather in Lisbon?";

const replies: Record<string, Pick<Turn, "answer" | "app">> = {
  [plans]: { answer: generativeMarkdownFixture },
  [weather]: { answer: "Here is the forecast. You can page through the days.", app: true },
};

export const reply = (question: string): Pick<Turn, "answer" | "app"> =>
  replies[question] ?? {
    answer: `<Alert title="Done" variant="success" description="${question.replaceAll('"', "")}" />`,
  };

export const seatsIn = (data: A2uiValue) =>
  typeof data === "object" && data !== null && "seats" in data ? Number(data["seats"]) : undefined;
