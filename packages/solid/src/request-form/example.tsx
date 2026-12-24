import "@culmen/css/request-form.css";
import "@culmen/css/text.css";
import type { FormValues } from "@culmen/core";
import { createSignal, Show } from "solid-js";
import { Text } from "../text/text.tsx";
import { RequestForm } from "./request-form.tsx";

export function Example() {
  const [answer, setAnswer] = createSignal<FormValues>();
  return (
    <Show when={!answer()} fallback={<Text>Thanks, the deploy has started.</Text>}>
      <RequestForm
        title="Where should I deploy the preview?"
        fields={[
          { name: "name", label: "Name", type: "text", required: true },
          { name: "copies", label: "Copies", type: "integer", min: 1, max: 5, value: 1 },
        ]}
        onAnswer={setAnswer}
      />
    </Show>
  );
}
