import { Actions, Content, Description, Media, Root, Title, WholeItem } from "./item.tsx";

export const Item = Object.assign(WholeItem, { Root, Media, Content, Title, Description, Actions });
export type * from "./types.ts";
