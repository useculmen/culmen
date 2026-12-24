export const topics = ["Account", "Billing", "Data", "People", "Something else"];

export interface SupportMessage {
  email: string;
  topic: string;
  text: string;
}

export interface SupportError {
  field: keyof SupportMessage;
  message: string;
}

export type SupportAnswer = { errors: SupportError[] } | { errors: null; number: string };
