export interface NotificationWay {
  value: string;
  label: string;
}

export interface NotificationChoice {
  way: string;
  isOn: boolean;
  fixed?: string | undefined;
}

export interface NotificationTopic {
  id: string;
  label: string;
  description?: string | undefined;
  group?: string | undefined;
  choices: readonly NotificationChoice[];
}

export interface NotificationTopicGroup {
  key: string;
  label: string | undefined;
  topics: NotificationTopic[];
}

export interface NotificationChoiceChange {
  topic: string;
  way: string;
  isOn: boolean;
}

export const choiceKey = (topic: string, way: string) => JSON.stringify([topic, way]);

export const choiceOf = ({ choices }: NotificationTopic, way: string) =>
  choices.find((choice) => choice.way === way);

export const choiceKeys = (topics: readonly NotificationTopic[]) =>
  topics.flatMap(({ id, choices }) => choices.map(({ way }) => choiceKey(id, way)));

export const topicGroups = (topics: readonly NotificationTopic[]): NotificationTopicGroup[] =>
  [...Map.groupBy(topics, ({ group }) => group)].map(([label, grouped], index) => ({
    key: String(index),
    label,
    topics: grouped,
  }));
