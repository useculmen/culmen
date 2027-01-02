import "@culmen/css/notification-settings.css";
import type { NotificationTopic } from "@culmen/core/engines/notifications";
import { createSignal } from "solid-js";
import { NotificationSettings } from "./notification-settings.tsx";

export function Example() {
  const [topics, setTopics] = createSignal<readonly NotificationTopic[]>([
    {
      id: "mentions",
      label: "Mentions",
      description: "Someone writes your name.",
      choices: [
        { way: "app", on: true },
        { way: "email", on: false },
      ],
    },
  ]);
  return (
    <NotificationSettings
      label="Notifications"
      ways={[
        { value: "app", label: "In app" },
        { value: "email", label: "Email" },
      ]}
      topics={topics()}
      onChoiceChange={({ topic, way, on }) => {
        setTopics((all) =>
          all.map((given) =>
            given.id === topic
              ? {
                  ...given,
                  choices: given.choices.map((choice) =>
                    choice.way === way ? { ...choice, on } : choice,
                  ),
                }
              : given,
          ),
        );
      }}
    />
  );
}
