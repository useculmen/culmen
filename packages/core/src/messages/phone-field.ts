import type { MessageGroup } from "../translate.ts";

export const phoneFieldMessages = {
  "phoneField.country": "Country",
  "phoneField.named": "{label}: {country}, {code}",
  "phoneField.none": "{label}: not chosen",
  "phoneField.search": "Search countries",
  "phoneField.empty": "No countries found",
  "phoneField.tooShort": "This number is too short.",
  "phoneField.tooShortFor": "This number is too short for {country}.",
  "phoneField.tooLong": "This number is too long.",
  "phoneField.tooLongFor": "This number is too long for {country}.",
  "phoneField.notNumber": "Enter a phone number, using digits.",
  "phoneField.noCountry": "Choose a country, or start with + and the country code.",
  "phoneField.unchecked": "This number has not been checked yet. Try again in a moment.",
} as const satisfies MessageGroup;
