import "@culmen/css/question.css";
import "@culmen/css/text.css";
import type { QuestionAnswer } from "@culmen/core";
import { createSignal, Show } from "solid-js";
import { Text } from "../text/text.tsx";
import { Question } from "./question.tsx";

export function Example() {
  const [answer, setAnswer] = createSignal<QuestionAnswer>();
  return (
    <Show when={!answer()} fallback={<Text>Thanks, that is set up.</Text>}>
      <Question
        question="Which database should I set up?"
        options={[
          { value: "postgres", label: "Postgres", description: "Already runs in staging" },
          { value: "sqlite", label: "SQLite", description: "No server to manage" },
        ]}
        onAnswer={setAnswer}
      />
    </Show>
  );
}
