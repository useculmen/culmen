import "@culmen/css/form.css";
import "@culmen/css/text.css";
import { defineFields } from "@culmen/core/engines/form";
import { createSignal, Show } from "solid-js";
import { Text } from "../text/text.tsx";
import { Form } from "./form.tsx";

const fields = defineFields([
  { name: "email", label: "Email", type: "email", autocomplete: "email", required: true },
  { name: "topic", label: "Topic", type: "choice", options: ["Billing", "Deliveries"] },
  { name: "text", label: "What happened?", type: "text", multiline: true, required: true },
]);

export function Example() {
  const [sentTo, setSentTo] = createSignal<string>();
  return (
    <Show when={!sentTo()} fallback={<Text>We answer at {sentTo()} within a day.</Text>}>
      <Form
        title="Contact us"
        fields={fields}
        submitLabel="Send"
        onSave={({ email }) => {
          setSentTo(email);
        }}
      />
    </Show>
  );
}
