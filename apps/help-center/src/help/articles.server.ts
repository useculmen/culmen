export interface Article {
  id: string;
  title: string;
  topic: string;
  summary: string;
  updatedAt: string;
  body: string;
}

export const articles: readonly Article[] = [
  {
    id: "invite-people",
    title: "Invite people to a workspace",
    topic: "People",
    summary: "Add people by email, and choose what they can do.",
    updatedAt: "2026-12-18T16:30:00Z",
    body: `People join a workspace by email. You need to be an **owner** to invite them.

## Send an invitation

1. Open **Settings**, then **People**.
2. Write one or more email addresses.
3. Choose a role, and press **Invite**.

An invitation works for 7 days. After that, send a new one.

## Roles

| Role | Reads | Edits | Pays |
| --- | --- | --- | --- |
| Viewer | Yes | No | No |
| Editor | Yes | Yes | No |
| Owner | Yes | Yes | Yes |`,
  },
  {
    id: "reset-password",
    title: "Reset your password",
    topic: "Account",
    summary: "Get a new link when you cannot sign in.",
    updatedAt: "2026-12-02T09:10:00Z",
    body: `You can set a new password from the sign-in page.

1. Press **Forgot password**.
2. Write the email address of your account.
3. Open the link in the email within one hour.

If no email arrives, look in your spam folder. A workspace with single sign-on has no password here, so ask the person who runs it.`,
  },
  {
    id: "read-invoice",
    title: "Find and read an invoice",
    topic: "Billing",
    summary: "Where invoices are, and what each line means.",
    updatedAt: "2026-11-27T13:45:00Z",
    body: `Every invoice is under **Settings**, then **Billing**. Owners also get each one by email.

- **Seats** counts the people who could edit in that month.
- **Credit** is what you paid for seats that you removed.
- **Tax** follows the address in your billing details.`,
  },
  {
    id: "change-plan",
    title: "Change or cancel a plan",
    topic: "Billing",
    summary: "Move between plans at any time, without losing work.",
    updatedAt: "2026-11-14T08:00:00Z",
    body: `An owner can change the plan under **Settings**, then **Billing**.

A larger plan starts at once. A smaller plan starts with the next invoice. When you cancel, everybody can still read the workspace for 90 days.`,
  },
  {
    id: "use-the-api",
    title: "Export your data with the API",
    topic: "Data",
    summary: "Read every document with a key and one request.",
    updatedAt: "2026-12-21T23:30:00Z",
    body: `Create a key under **Settings**, then **API**. Then send it with each request.

\`\`\`ts
const response = await fetch("https://api.example.com/v1/documents", {
  headers: { Authorization: \`Bearer \${key}\` },
});
const { documents, next } = await response.json();
\`\`\`

One answer holds up to 100 documents. Send \`next\` as \`from\` to read more. The API allows 60 requests a minute.`,
  },
  {
    id: "restore-document",
    title: "Restore a deleted document",
    topic: "Data",
    summary: "Deleted documents stay in the bin for 30 days.",
    updatedAt: "2026-10-30T11:20:00Z",
    body: `Open **Bin** at the end of the sidebar, choose the document and press **Restore**. It goes back to its folder, with its comments and its history.

After 30 days a document is gone for good, and we cannot bring it back.`,
  },
];

const words = (text: string) => text.toLowerCase().match(/[a-z]{3,}/g) ?? [];

const common = new Set(["and", "the", "for", "how", "can", "you", "what", "with", "are", "does"]);

export const findArticles = (query: string) => {
  const wanted = words(query).filter((word) => !common.has(word));
  if (wanted.length === 0) return query.trim() ? [] : articles;
  const score = ({ title, topic, summary, body }: Article) => {
    const heading = `${title} ${topic}`.toLowerCase();
    const text = `${summary} ${body}`.toLowerCase();
    return wanted.reduce(
      (sum, word) => sum + (heading.includes(word) ? 3 : 0) + (text.includes(word) ? 1 : 0),
      0,
    );
  };
  return articles
    .map((article) => ({ article, score: score(article) }))
    .filter((found) => found.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .map(({ article }) => article);
};
