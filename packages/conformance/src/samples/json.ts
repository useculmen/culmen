export const jsonPerson = { name: "Ada", tags: ["admin"], age: 36, team: null };

export const jsonResponse = {
  id: "inv_2041",
  customer: { name: "Harbor Books", email: "accounts@example.com", vat: null },
  paid: false,
  total: 1284.5,
  lines: [
    { name: "Seats", count: 12, price: 99 },
    { name: "Setup", count: 1, price: 96.5 },
  ],
  tags: [],
  note: "Send a copy to the bookkeeper before the end of the month, and keep the order number on it.",
};

export const oddJson = {
  "": "an empty key",
  "two words": 2,
  "https://example.com/a?b=1": true,
  "line\nbreak": "tab\tand \u202Eturned text",
  long: "The same words again. ".repeat(60),
  big: 12345678901234567890n,
  missing: undefined,
  limit: Number.POSITIVE_INFINITY,
} as never;

export const longJson = Array.from({ length: 1000 }, (_, index) => ({
  id: index,
  name: `Row ${index}`,
  open: index % 3 === 0,
}));

export const jsonWidth = "min(30rem, 100vw - 2rem)";
