import { Actions, Description, Media, Root, Title, WholeEmpty } from "./empty.tsx";

export const Empty = Object.assign(WholeEmpty, { Root, Media, Title, Description, Actions });
export type * from "./types.ts";
