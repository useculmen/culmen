import "@culmen/css/request-form.css";
import "@culmen/css/text.css";
import type { FormField, FormValues } from "@culmen/core";
import { createSignal, For } from "solid-js";
import { Text } from "../text/text.tsx";
import { RequestForm } from "./request-form.tsx";

const requests: { id: string; title: string; fields: FormField[] }[] = [
  {
    id: "deploy",
    title: "Where should I deploy the preview?",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "copies", label: "Copies", type: "integer", min: 1, max: 5, value: 1 },
    ],
  },
];

export function Example() {
  const [answers, setAnswers] = createSignal<Record<string, FormValues>>({});
  return (
    <For
      each={requests.filter(({ id }) => !answers()[id])}
      keyed={({ id }) => id}
      fallback={<Text>Thanks, the deploy has started.</Text>}
    >
      {(request) => (
        <RequestForm
          title={request().title}
          fields={request().fields}
          onAnswer={(values) => setAnswers((all) => ({ ...all, [request().id]: values }))}
        />
      )}
    </For>
  );
}
