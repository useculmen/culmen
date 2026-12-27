import { browserStore } from "@culmen/core";

export interface User {
  id: string;
  name: string;
}

const users: readonly User[] = [
  { id: "ada", name: "Ada Reyes" },
  { id: "ben", name: "Ben Ito" },
  { id: "cal", name: "Cal Okoye" },
  { id: "dara", name: "Dara Lind" },
];

const isNumber = (saved: unknown) => typeof saved === "number";

const lastUser = browserStore("team-whiteboard-last-user", {
  fallback: () => -1,
  accept: isNumber,
});

const userOfTab = browserStore("team-whiteboard-user", {
  fallback: () => (lastUser.read() + 1) % users.length,
  accept: isNumber,
  storage: "session",
});

export const sampleUser = () => {
  const index = userOfTab.read();
  if (userOfTab.write(index)) lastUser.write(index);
  return users[index] ?? users[0]!;
};
