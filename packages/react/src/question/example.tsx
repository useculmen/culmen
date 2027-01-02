"use client";

import "@culmen/css/question.css";
import "@culmen/css/text.css";
import type { QuestionAnswer } from "@culmen/core";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { Question } from "./index.ts";

export function Example() {
  const [answer, setAnswer] = useState<QuestionAnswer>();
  if (answer) return <Text>Thanks, that is set up.</Text>;
  return (
    <Question
      question="Which database should I set up?"
      options={[
        { value: "postgres", label: "Postgres", description: "Already runs in staging" },
        { value: "sqlite", label: "SQLite", description: "No server to manage" },
      ]}
      onAnswer={setAnswer}
    />
  );
}
