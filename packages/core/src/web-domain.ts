const domain = /^(?:https|wss):\/\/(?:\*\.)?[a-z\d-]+(?:\.[a-z\d-]+)*(?::\d{1,5})?$/i;

export const isWebDomain = (value: unknown): value is string =>
  typeof value === "string" && domain.test(value);
