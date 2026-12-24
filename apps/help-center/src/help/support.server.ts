import { topics, type SupportAnswer, type SupportError, type SupportMessage } from "./support.ts";

const isEmail = (text: string) =>
  text.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(text);

const problemsIn = ({ email, topic, text }: SupportMessage) => {
  const errors: SupportError[] = [];
  if (!isEmail(email))
    errors.push({ field: "email", message: "Enter an email address, like name@example.com" });
  if (!topics.includes(topic)) errors.push({ field: "topic", message: "Choose a topic" });
  if (text.length < 10)
    errors.push({ field: "text", message: "Write at least 10 characters about the problem" });
  if (text.length > 5000)
    errors.push({ field: "text", message: "Write at most 5,000 characters about the problem" });
  return errors;
};

export const receive = (message: SupportMessage): SupportAnswer => {
  const errors = problemsIn(message);
  if (errors.length > 0) return { errors };
  return { errors: null, number: `H-${1000 + message.text.length}` };
};
