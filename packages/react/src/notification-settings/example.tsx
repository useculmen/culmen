"use client";

import "@culmen/css/notification-settings.css";
import type { NotificationTopic } from "@culmen/core/engines/notifications";
import { useState } from "react";
import { NotificationSettings } from "./index.ts";

export function Example() {
  const [topics, setTopics] = useState<readonly NotificationTopic[]>([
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
      topics={topics}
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
